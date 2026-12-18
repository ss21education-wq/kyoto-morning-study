import { atlases, photoNotes } from './content/photo-atlas.js';
import { groups, lessons, columns, images } from './content/catalog.js';
import { mountQuiz } from './quiz.js';
import { themes } from './content/themes.js';
import { lessonMaterials, columnMaterials } from './content/reading-materials.js';
import { renderWorldHeritage } from './world-heritage.js';
import { createReadingPager } from './reading-pager.js';
import { playPaperTurn } from './paper-turn.js?v=2';
import { placeGuides } from './content/place-guides.js';

const root = document.querySelector('main');
const params = new URLSearchParams(location.search);
const morning = document.documentElement.dataset.design === 'morning';
const tabletSelection = document.documentElement.dataset.selection === 'tablet';
const sharedPath = morning ? '../' : './';
const chapterStorageKey = 'kyoto-last-reading-chapter';
function readLocalProgress(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}
function writeLocalProgress(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
function resumeLink() {
  const saved = readLocalProgress(chapterStorageKey);
  const item = lessons.find(lesson => lesson.id === saved?.lesson);
  if (!item || !Number.isInteger(saved.page) || saved.page < 1) return '';
  const query = new URLSearchParams({lesson:item.id, page:saved.page});
  if (Number.isInteger(saved.part) && saved.part > 0) query.set('part', saved.part);
  if (saved.quiz === true) query.set('view', 'quiz');
  return `<a class="text-link resume-reading" href="?${esc(query)}">第${item.number}回の${saved.quiz === true ? 'クイズを再開' : '続きを読む'}</a>`;
}
const siteTitle = morning ? '京都を知る、朝の１０分' : '朝10分、京都を知る。';
const homeCopy = {
  title:'朝10分、<br>京都を知る。',
  headline:'知ってから行くと、見える景色が変わる。',
  lead:'歴史、文化、人びとの暮らし。毎朝ひとつ、京都の話を読もう。'
};
const aboutText = '京都を歩く前に、歴史や文化を自分のペースで読める修学旅行の事前学習サイトです。各回の最後に、読んだことを確かめる5問があります。気になる話題は、ポスターづくりや現地での見学にもつなげてみてください。';
const esc = (value = '') => String(value).replace(/[&<>"']/g, symbol => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[symbol]));
const svgImages = new Set(['map', 'capital-region', 'shijo-bridge', 'daigo-map', 'shijo-walk', 'daigokuden', 'imamiyajinja-approach', 'hanafuda-motifs', 'mikoshi-carrying']);
const wideMapImages = new Set(['shijo-bridge', 'daigo-map', 'daigokuden', 'imamiyajinja-approach']);
const assetPath = image => `${sharedPath}assets/${esc(image)}.${svgImages.has(image) ? 'svg' : 'webp'}`;
const photo = (image, css = '', {decorative = false, priority = false} = {}) =>
  `<img class="${css}" src="${assetPath(image)}" alt="${decorative ? '' : esc(images[image])}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
const figure = (image, caption = images[image], enlarge = false) => `<figure>${photo(image)}<figcaption>${esc(caption)} ${enlarge ? '<button type="button" class="plain atlas-enlarge" data-atlas-enlarge aria-haspopup="dialog">写真を大きく見る</button>' : ''}
  <a class="text-link" href="?credits#${esc(image)}">資料の出典</a>
  </figcaption></figure>`;
function emphasize(text, keywords = []) {
  if (!keywords.length) return esc(text);
  const terms = [...keywords].sort((a, b) => b.length - a.length);
  const escaped = terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pieces = String(text).split(new RegExp(`(${escaped.join('|')})`, 'g'));
  return pieces.map((piece, index) => index % 2
    ? `<strong class="book-keyword">${esc(piece)}</strong>` : esc(piece)).join('');
}
function materialMarkup(material) {
  if (!material) return '';
  const {title, photos, lines, links} = material;
  if (tabletSelection && !title && !photos && !lines && !links && !material.crop) return '';
  return `<div class="reading-material">
    ${title ? `<h3>${esc(title)}</h3>` : ''}
    ${photos ? `<div class="material-photos">${photos.map(([image, caption]) => figure(image, caption)).join('')}</div>` : ''}
    ${material.crop ? `<figure class="material-crop">${photo(material.crop, '', {decorative:true})}<figcaption>同じ写真から建物の上だけを拡大</figcaption></figure>` : ''}
    ${lines ? `<dl>${lines.map(([label,text]) => `<div><dt>${esc(label)}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl>` : ''}
    ${links ? `<ul>${links.map(([label,url,newTab]) => `<li><a class="text-link" href="${esc(url)}"${newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(label)}</a></li>`).join('')}</ul>` : ''}
  </div>`;
}
const paragraphs = (values, keywords) => values.map(item => `<p>${emphasize(item,keywords)}</p>`).join('');
const bibliography = sources => `<ul class="credit-list">${sources.map(([label,url]) => `<li><a class="text-link" href="${esc(url)}">${esc(label)}</a></li>`).join('')}<li><a class="text-link" href="?credits">写真・地図の出典と利用条件</a></li></ul>`;

function card(item) {
  const content = `${photo(item.image, 'card-image', {decorative:true})}<div class="card-body"><div class="meta"><span>第${item.number}回</span><span class="badge ${item.format ? '' : 'pending'}">${esc(themes[item.id]?.name || item.format || '準備中')}</span></div><h3>${esc(item.title)}</h3><p>${esc(item.description)}</p></div>`;
  return `<article class="card">${item.format ? `<a href="?lesson=${item.id}">${content}</a>` : content}</article>`;
}

function renderHome() {
  const ready = lessons.filter(item => item.format);
  const filters = [['all','すべて'], ...groups.map((group, index) => [String(index),group])];
  root.innerHTML = `
    <section class="hero" aria-labelledby="site-title">
      ${photo('hero','',{priority:true})}
      <div class="wrap"><p class="kicker">修学旅行の事前学習</p><h1 id="site-title">${morning ? '京都を知る、<br>朝の１０分' : homeCopy.title}</h1>
      <p class="catch">${homeCopy.headline}</p>
      <p class="lead">${homeCopy.lead}</p>
      <a class="cta" href="?lesson=${ready[0].id}">第${ready[0].number}回を読む</a></div>
      <a class="hero-credit" href="?credits#hero">京都・東山 八坂の塔</a>
    </section>
    <div class="wrap home-grid">
      <section id="lessons" aria-labelledby="lessons-title">
        <div class="section-head"><span class="kicker">メイン教材</span><h2 id="lessons-title">京都を知る10分間</h2><p>全${lessons.length}回</p>${resumeLink()}</div>
        <section class="theme-guide" aria-labelledby="theme-guide-heading">
          <h3 id="theme-guide-heading">テーマ学習の入口</h3>
          <p>第9〜14回に一つずつ、ポスターづくりにつながる六つのテーマがあります。</p>
          <ul>${Object.entries(themes).map(([id, theme]) => `<li><a class="text-link" href="?lesson=${id}">第${lessons.find(item => item.id === id).number}回　${esc(theme.name)}</a></li>`).join('')}</ul>
        </section>
        <div class="filters" role="group" aria-label="教材を絞り込む">${filters.map(([key,label]) => `<button type="button" data-filter="${key}" aria-controls="lesson-cards" aria-pressed="${key === 'all'}">${label}</button>`).join('')}</div>
        <div id="lesson-cards" class="cards"></div>
        <p id="filter-status" class="sr-only" role="status"></p>
        <section class="about" id="about"><h2>このサイトについて</h2><p>${aboutText}</p></section>
      </section>
      <div class="home-side">
      <aside class="side" id="columns" aria-labelledby="column-title">
        <div class="column-head"><span class="kicker">コラム</span><h2 id="column-title">そもそも、なんで？</h2><p>先生も知らないかも？ 京都の素朴な疑問。</p></div>
        <div class="column-list">${columns.slice(0,3).map(item => `<a class="column-link" href="?column=${item.id}">${photo(item.image,'',{decorative:true})}<div><p class="meta">${item.minutes}</p><h3>${esc(item.title)}</h3></div></a>`).join('')}</div>
        <a class="cta all-columns" href="?columns">コラム全${columns.length}本を見る</a>
      </aside>
      <section class="side wh-home" id="world-heritage" aria-labelledby="world-heritage-title"></section>
      </div>
    </div>`;

  renderWorldHeritage(root.querySelector('#world-heritage'), assetPath);
  const list = document.querySelector('#lesson-cards');
  const status = document.querySelector('#filter-status');
  const buttons = [...document.querySelectorAll('[data-filter]')];
  const ordered = [...ready, ...lessons.filter(item => !item.format)];
  const show = filter => {
    const items = filter === 'all' ? ordered : lessons.filter(item => item.group === Number(filter));
    list.innerHTML = items.map(card).join('');
    status.textContent = `${items.length}件の教材を表示中`;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
  };
  buttons.forEach(button => button.addEventListener('click', () => show(button.dataset.filter)));
  show('all');
}

function frame(item, kind, content) {
  document.title = `${item.title} | ${siteTitle}`;
  const isColumn = kind === 'column';
  root.innerHTML = `<article class="article">
    <div class="breadcrumbs"><a class="text-link" href="${esc(item.returnLink || (isColumn ? '?columns' : './#lessons'))}">${esc(item.returnTitle || (isColumn ? 'コラム一覧に戻る' : '教材一覧に戻る'))}</a></div>
    <header><p class="kicker">${isColumn ? `${item.returnLink ? 'サブコラム' : 'そもそも、なんで？'} · ${item.minutes}` : `第${item.number}回 · ${item.format} · 約10分`}</p>
    <h1 id="article-title" tabindex="-1">${esc(item.title)}</h1></header>${content}</article>`;
}

function comparisonPage(materials, keywords) {
  return `<div class="book-comparison">${materials.map(({image,title,text}) =>
    `<div>${figure(image,title)}${paragraphs([text], keywords)}</div>`).join('')}</div>`;
}

function bindPageSwipe(page, turnPage) {
  let start;
  let swiped = false;
  page.addEventListener('pointerdown', event => {
    start = null;
    swiped = false;
    if (event.pointerType !== 'touch' || !event.isPrimary ||
        event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    start = {id:event.pointerId, x:event.clientX, y:event.clientY};
  });
  page.addEventListener('pointercancel', () => { start = null; });
  page.addEventListener('pointerup', event => {
    if (start?.id !== event.pointerId) return;
    const horizontal = event.clientX - start.x;
    const vertical = event.clientY - start.y;
    start = null;
    if (Math.abs(horizontal) >= 55 && Math.abs(horizontal) >= 1.5 * Math.abs(vertical) &&
        !window.getSelection()?.toString()) {
      swiped = true;
      turnPage(horizontal < 0 ? 1 : -1);
    }
  });
  page.addEventListener('click', event => {
    if (!swiped || event.detail === 0) return;
    swiped = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}

const atlasUrl = '?lesson=heritage-photos';
const photoCategory = note => note.registered ? '世界遺産の登録地' : '参考写真（世界遺産の登録外）';
const photoUrl = key => `${atlasUrl}&photo=${encodeURIComponent(key)}`;

function photoWatch({watch:[inPhoto, onsite], appeal, interpretation, material, appealLabel = '何が美しい？', interpretationLabel = '何を表している？'}) {
  return `<aside class="photo-watch" aria-label="注目ポイント">
    <h3>注目ポイント</h3>
    ${appeal ? `<p><strong>${esc(appealLabel)}</strong> ${esc(appeal)}</p>` : ''}
    <p><strong>写真で</strong> ${esc(inPhoto)}</p>
    ${interpretation ? `<p><strong>${esc(interpretationLabel)}</strong> ${esc(interpretation)}</p>` : ''}
    ${materialMarkup(material)}
    <p><strong>現地で</strong> ${esc(onsite)}</p>
  </aside>`;
}

function photoTrail(key, {column,lesson,confirmLesson}) {
  const related = columns.find(item => item.id === column);
  const linkedLesson = lessons.find(item => item.id === lesson);
  return `${related || linkedLesson ? `<aside class="photo-note" aria-label="関連する読み物">
    ${related ? `<a class="text-link" href="?column=${related.id}&from=${key}">関連コラム「${esc(related.title)}」</a>` : ''}
     ${linkedLesson ? (confirmLesson
      ? `<button type="button" class="plain" data-confirm-lesson aria-haspopup="dialog">関連教材・第${linkedLesson.number}回を開く</button>`
      : `<a class="text-link" href="?lesson=${linkedLesson.id}">関連教材「${esc(linkedLesson.title)}」</a>`) : ''}
    </aside>` : ''}<button type="button" class="plain atlas-return" data-atlas>写真一覧・地図に戻る</button> <button type="button" class="plain atlas-return" data-atlas-location>この写真の場所を地図で見る</button>`;
}

function atlasMarkup({places,notes,region}, viewed, selected) {
  const markers = places.map(({name,x,y,photos}, index) => {
    const read = photos.filter(key => viewed.has(key)).length;
    const category = photoCategory(notes[photos[0]]);
    return `<button type="button" class="atlas-pin" style="left:${x}%;top:${y}%" data-place="${index}"
      aria-label="${esc(name)}、${category}、${read}/${photos.length}枚 閲覧済み" aria-pressed="${selected === index}" data-viewed="${read === photos.length}">${index + 1}</button>`;
  }).join('');
  const keys = selected === null ? Object.keys(notes) : places[selected].photos;
  const hasMapNotes = places.some(place => place.mapNote);
  return `
    <div class="atlas-summary"><p>地図の印や写真を選んで、気になる場所から見てみよう。写真を開くと閲覧済みになります。</p>
      <p class="atlas-count" role="status">${viewed.size} / ${Object.keys(notes).length}枚 閲覧済み</p></div>
    <div class="atlas-layout">
      <div>
        <div class="atlas-map" role="group" aria-label="${esc(region)}の見取り図">
          <svg viewBox="0 0 320 280" preserveAspectRatio="none" aria-hidden="true">
            <rect width="320" height="280" fill="#eeeade"/>
            <path d="M0 0H320V280L294 266 267 223 271 175 286 123 271 64 238 35 190 22 126 26 81 46 53 78 58 117 38 158 45 211 18 280H0Z" fill="#d8e3cf"/>
            <path d="M41 127H268M41 157H260M45 183H257M59 77H260M86 50V197M120 45V204M154 40V214M196 38V182" stroke="#faf8ee" stroke-width="4"/>
            <path d="M176 0Q151 31 177 64T180 117Q173 155 173 177T167 210M320 220Q282 219 278 238T249 278" fill="none" stroke="#8aabb1" stroke-width="5"/>
            <text x="103" y="105" font-size="12" fill="#4c5646">京都市街</text>${hasMapNotes ? '<text x="20" y="153" font-size="12" fill="#4c5646">嵐山</text>' : '<text x="211" y="241" font-size="12" fill="#4c5646">宇治</text>'}
            <text x="285" y="25" font-size="12" fill="#4c5646">↑ 北</text>
          </svg>${markers}
        </div>
        <p class="atlas-caption">位置関係を示した模式図</p>
        <div class="atlas-legend${hasMapNotes ? ' atlas-legend-notes' : ''}">${places.map(({name,photos,mapNote}, index) => `<button class="plain" type="button" data-place="${index}" aria-pressed="${selected === index}">${index+1}. ${esc(name)}${photos.every(key => viewed.has(key)) ? ' ✓' : ''}${mapNote ? `<span class="atlas-map-note">${esc(mapNote)}</span>` : ''}</button>`).join('')}</div>
      </div>
      <div><div class="atlas-list-head"><h3>${selected === null ? 'すべての写真' : esc(places[selected].name)}</h3>
        ${selected !== null ? '<button class="plain" type="button" data-place="all">全写真を表示</button>' : ''}</div>
      <div class="atlas-photos">${keys.map(key => `<button class="atlas-card" type="button" data-photo="${key}">
        ${photo(notes[key].image || key,'atlas-thumbnail',{decorative:true})}<span class="atlas-photo-name">${esc(notes[key].name)}</span>
        <span class="atlas-photo-kind">${photoCategory(notes[key])}</span>
        <span class="atlas-viewed">${viewed.has(key) ? '✓ 閲覧済み' : '未閲覧'}</span></button>`).join('')}</div></div>
    </div>`;
}

const capitalSites = [
  {id:'①',label:'大阪湾に近い平地',x:24,y:79},
  {id:'②',label:'淀川の近くの平地',x:45,y:62},
  {id:'③',label:'桂川と鴨川の間の平地',x:61.9,y:28.1,actual:true},
  {id:'④',label:'琵琶湖の南側の平地',x:81,y:46},
  {id:'⑤',label:'奈良方面の平地',x:68,y:73}
];
const actualCapital = capitalSites.find(site => site.actual);
const nagaokaMarker = (hidden = false) => `<div class="capital-location nagaoka-location" style="left:52.5%;top:42%"${hidden ? ' hidden' : ''}><span>長岡京（長岡宮のあたり）</span></div>`;
const nagaokaLink = '<a class="text-link" href="?subcolumn=nagaoka-kyo">長岡京についてもっと知りたい人はここ！</a>';
const capitalTerrain = [
  ['淀川の河口と大阪湾に近い。海へ出やすい。','河口に近い低い平地が広がる。','図では、山地から離れた海側の平地にある。'],
  ['淀川の本流に近く、舟で上下流へ行き来できる。','淀川に沿う平地。図では川が近いので、大水のときも考えたい。','図では、川沿いの向こうに山地がある。'],
  ['東の鴨川と西の桂川から、南の淀川方面につながる。','二つの川の間にまとまった平地があり、道や建物を並べられる。','北・東・西に山があり、南が開けている。'],
  ['琵琶湖の南にある。湖と、その先へ続く水路に注目。','湖の南側に平地がある。図では、湖と山地に挟まれたところにある。','湖の周辺にも山がある。山と湖の間で平地の広さを比べよう。'],
  ['図の大きな川は、この候補より北側に見える。','奈良方面に続く平地にある。','南東側に山地が見える。']
];

function capitalComparisonMap() {
  return `<div class="capital-map">
    ${photo('capital-region')}
    <div class="capital-location" style="left:${actualCapital.x}%;top:${actualCapital.y}%"><span>平安京</span></div>
    ${nagaokaMarker()}
  </div><p class="atlas-caption">二つの都の位置関係を示す模式図。印は都全体の範囲ではなく、位置の目安。</p>`;
}

function capitalMapMarkup(clues) {
  return `<div class="capital-map">
    ${photo('capital-region','',{priority:true})}
    <svg class="capital-clue-overlay" viewBox="0 0 900 540" aria-hidden="true">
      <g data-terrain="0" fill="none" stroke="#075a84" stroke-width="9" stroke-linecap="round">
        <path d="M478 72Q478 118 499 136T503 191Q505 226 531 239T526 281L494 310M577 71Q597 95 592 123T585 169Q580 195 560 219T528 249M731 200Q740 223 718 243T668 263Q634 269 600 290T494 310M494 310Q451 317 425 343T368 369Q328 376 303 403T257 422L189 454"/>
      </g>
      <g data-terrain="1" fill="#e9aa37" fill-opacity=".38"><ellipse cx="553" cy="173" rx="23" ry="50"/><ellipse cx="402" cy="392" rx="164" ry="29" transform="rotate(-19 402 392)"/><ellipse cx="723" cy="297" rx="33" ry="21"/><ellipse cx="610" cy="428" rx="46" ry="31"/></g>
      <g data-terrain="2" fill="#34724b" fill-opacity=".35"><path d="M0 0H900V72L850 60 807 85 751 73 722 128 683 151 665 235 638 270 614 240 606 171 582 98 545 96 529 118 505 118 485 156 473 201 443 229 405 222 382 244 335 237 305 281 267 283 229 318 169 300 139 335 82 326 44 351 0 345Z"/><path d="M900 382L851 361 809 384 754 351 713 381 691 425 660 447 650 500 604 531 576 540H900Z"/></g>
    </svg>
    <div class="capital-location" style="left:${actualCapital.x}%;top:${actualCapital.y}%" hidden><span>平安京（${actualCapital.id}）</span></div>
    ${nagaokaMarker(true)}
    <div class="capital-candidates" role="group" aria-label="都を建てる場所の候補">
      ${capitalSites.map(({id,label,x,y}) => `<button type="button" class="atlas-pin" data-capital-site="${id}"
        style="left:${x}%;top:${y}%" aria-label="${id}、${label}" aria-pressed="false">${id}</button>`).join('')}
    </div>
  </div>
  <p class="atlas-caption">緑は山地、うすい黄色は平地、青は川や湖・海。位置関係を示す模式図です。 <a class="text-link" href="?credits#capital-region">地図の出典</a></p>
  <div class="capital-clues" role="group" aria-label="地図の手がかり">
    ${clues.map(({label},index) => `<button type="button" class="plain" data-map-clue="${index}" aria-pressed="false">${esc(label)}</button>`).join('')}
  </div>
  <div class="capital-observation" role="status"></div>
  <div class="capital-check">
    <span class="capital-count" aria-live="polite"></span>
    <button type="button" class="cta" data-map-reveal aria-controls="capital-answer" aria-haspopup="dialog" disabled>平安京の場所を確認する</button>
  </div>`;
}

function capitalAnswerMarkup() {
  return `<dialog class="capital-answer" id="capital-answer" aria-labelledby="capital-answer-title">
    <header class="capital-answer-heading">
      <h2 id="capital-answer-title" tabindex="-1">③が794年の平安京</h2>
      <form method="dialog"><button type="submit" class="plain">閉じる</button></form>
    </header>
    <p data-capital-contrast></p>
    <div class="capital-zoom">
      <figure>
        <div class="capital-zoom-graphic">${photo('map')}
          <span style="left:73%;top:41%" aria-hidden="true">川</span>
          <span style="left:56%;top:63%" aria-hidden="true">平地</span>
          <span style="left:81%;top:18%" aria-hidden="true">山</span>
        </div>
        <figcaption>茶色の枠が平安京。 <a class="text-link" href="?credits#map">地図の出典</a></figcaption>
      </figure>
      <ul>
        <li><strong>川</strong>　鴨川と桂川。南へ続く水路で米や木を運べる。</li>
        <li><strong>平地</strong>　二つの川の間に、家や役所を建てられる。</li>
        <li><strong>山</strong>　三方に山。近ければ木を運びやすい。南は開けている。</li>
      </ul>
    </div>
    <p>都を移す決め手までは、地図だけでは分からない。</p>
    <div class="capital-answer-actions"><a class="text-link" href="?subcolumn=nagaoka-kyo">長岡京の裏話</a><button type="button" class="plain" data-map-reset>候補を選び直す</button></div>
  </dialog>`;
}

function captureTurningPage(page, direction) {
  if (!direction || !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) return null;
  const sheet = page.querySelector(':scope > .book-sheet');
  if (!sheet) return null;
  const leaf = document.createElement('div');
  leaf.className = 'page-leaf';
  leaf.inert = true;
  leaf.setAttribute('aria-hidden', 'true');
  leaf.style.height = `${sheet.getBoundingClientRect().height}px`;
  const front = sheet.cloneNode(true);
  front.removeAttribute('aria-labelledby');
  front.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
  front.classList.add('page-leaf-front');
  leaf.append(front);
  if (!tabletSelection) {
    const back = document.createElement('div');
    back.className = 'page-leaf-back';
    leaf.append(back);
    const finish = event => { if (event.target === leaf) leaf.remove(); };
    leaf.addEventListener('animationend', finish);
    leaf.addEventListener('animationcancel', finish);
  }
  return leaf;
}

function mountBook(item, kind, chapters, {sources, questions, activities = [], keywords = []}) {
  const isLesson = kind === 'lesson';
  const deferred = Object.values(atlases[item.id]?.notes || {}).find(note => note.confirmLesson);
  const destination = deferred && lessons.find(entry => entry.id === deferred.lesson);
  const theme = themes[item.id] ? `<p class="theme-label">テーマ学習　<strong>${esc(themes[item.id].name)}</strong></p>` : '';
  const chapterIndex = tabletSelection ? '' : `<aside class="book-index" aria-label="目次">
    <details open>
      <summary>目次</summary>
      <ol>${chapters.map(({title}, index) => `<li><button type="button" data-chapter="${index}">${esc(title)}</button></li>`).join('')}</ol>
    </details>
  </aside>`;
  if (tabletSelection) document.body.classList.add('tablet-reading');
  frame(item, kind, `
    ${tabletSelection ? `<div class="tablet-book-tools">
      ${theme}
      ${item.returnLink ? `<a class="text-link" href="${esc(item.returnLink)}">${esc(item.returnTitle)}</a>` : ''}
      <nav class="tablet-chapters" aria-label="章を選ぶ">
        ${chapters.map(({title}, index) => `<button type="button" data-chapter="${index}" aria-label="${index + 1}、${esc(title)}"><span>${index + 1}</span></button>`).join('')}
      </nav>
      <button type="button" class="plain" id="tablet-sources-open" aria-haspopup="dialog">参考資料・出典</button>
    </div>` : theme}
    <div class="book">
      ${chapterIndex}
      <div class="book-content">
        <div id="book-reading">
          <div id="book-page"></div>
          <nav class="book-controls" id="book-turn" aria-label="ページめくり">
            <button type="button" class="plain" id="book-prev">前のページ</button>
            <span class="book-position-group"><span id="book-position" role="status"></span><small class="book-swipe-hint">左右にスワイプ</small></span>
            <button type="button" class="cta" id="book-next">次のページ</button>
          </nav>
          <div class="book-controls hint-controls" id="hint-controls" hidden>
            <span>本文の手がかり</span>
            <button type="button" class="cta" id="hint-return">問題に戻る</button>
          </div>
        </div>
        ${isLesson ? `<section id="quiz" class="book-quiz" aria-labelledby="quiz-title" hidden>
          <p class="kicker">確認クイズ</p>
          <h2 id="quiz-title" tabindex="-1">クイズタイム</h2>
          <div id="quiz-items"></div>
          ${tabletSelection ? `<dialog id="tablet-review-dialog" class="quiz-result" aria-label="本文でもう一度確かめる">
            <div id="quiz-review" class="quiz-review" hidden></div>
            <form method="dialog"><button type="submit" class="plain">閉じる</button></form>
          </dialog>` : '<div id="quiz-review" class="quiz-review" hidden></div>'}
          <dialog id="quiz-result" class="quiz-result" aria-labelledby="quiz-result-title" aria-describedby="quiz-result-message">
            <div class="result-celebration" aria-hidden="true" hidden>✦ ✧ 🏆 ✧ ✦</div>
            <h3 id="quiz-result-title">クイズの結果</h3>
            <dl><div><dt>正解</dt><dd id="quiz-result-score"></dd></div><div><dt>ヒントを見た問題</dt><dd id="quiz-result-hints"></dd></div></dl>
            <p id="quiz-result-message"></p>
            <form method="dialog"><button type="submit" class="cta" autofocus>閉じる</button></form>
          </dialog>
          <nav class="book-controls" aria-label="問題の切り替え">
            <button type="button" class="plain" id="quiz-prev">前の問題</button>
            <span id="quiz-position" role="status"></span>
            <button type="button" class="cta" id="quiz-next">次の問題</button>
          </nav>
          <div class="quiz-actions"><button type="button" class="plain" id="retry">解き直す</button><button type="button" class="plain" id="quiz-return">本文を読み返す</button>${tabletSelection ? '<button type="button" class="plain" id="tablet-review-open" hidden>結果を振り返る</button>' : ''}</div>
        </section>` : ''}
      </div>
    </div>
    ${tabletSelection ? `<dialog id="tablet-sources" class="quiz-result" aria-label="参考資料・出典">
      <ul class="credit-list tablet-page-credits" aria-label="このページの写真・地図の出典"></ul>
      ${bibliography(sources)}<form method="dialog"><button type="submit" class="plain">閉じる</button></form>
    </dialog>` : `<details class="book-sources"><summary>参考資料・出典</summary>${bibliography(sources)}</details>`}
    ${atlases[item.id] ? `<dialog id="atlas-image-dialog" class="atlas-image-dialog" aria-labelledby="atlas-image-title">
      <header><h3 id="atlas-image-title"></h3><button type="button" class="plain" data-close-atlas-image autofocus>閉じる</button></header>
      <div data-large-atlas-image></div>
    </dialog>` : ''}
    ${chapters.some(chapter => chapter.mapClues) ? capitalAnswerMarkup() : ''}
    ${destination ? `<dialog id="related-lesson-dialog" class="quiz-result" aria-labelledby="related-lesson-title" aria-describedby="related-lesson-message">
      <h3 id="related-lesson-title">第${destination.number}回の資料に移ります</h3>
      <p id="related-lesson-message">第${item.number}回の学習を終えてからアクセスしましょう。</p>
      <form class="related-lesson-actions" method="dialog">
        <button type="button" class="plain" data-stay-lesson autofocus>第${item.number}回にとどまる</button>
        <a class="cta" href="?lesson=${destination.id}">第${destination.number}回に移る</a>
      </form>
    </dialog>` : ''}
  `);

  root.querySelector('.article').classList.add('reader');
  const find = selector => root.querySelector(selector);
  const page = find('#book-page');
  const capitalAnswer = find('#capital-answer');
  const pageCredits = find('.tablet-page-credits');
  find('#tablet-sources-open')?.addEventListener('click', () => find('#tablet-sources').showModal());

  function collectPageCredits() {
    if (!pageCredits) return;
    const known = new Set([...pageCredits.querySelectorAll('a')].map(link => link.href));
    for (const link of page.querySelectorAll('figcaption a[href^="?credits#"], .atlas-caption a[href^="?credits#"]')) {
      if (known.has(link.href)) {
        link.remove();
        continue;
      }
      known.add(link.href);
      pageCredits.append(document.createElement('li'));
      pageCredits.lastElementChild.append(link);
    }
  }
  const relatedDialog = find('#related-lesson-dialog');
  if (relatedDialog) {
    page.addEventListener('click', event => {
      if (event.target.closest('[data-confirm-lesson]')) relatedDialog.showModal();
    });
    relatedDialog.querySelector('[data-stay-lesson]').addEventListener('click', () => relatedDialog.close());
  }
  const photoDialog = find('#atlas-image-dialog');
  if (photoDialog) {
    page.addEventListener('click', event => {
      if (!event.target.closest('[data-atlas-enlarge]')) return;
      const chapter = chapters[current];
      photoDialog.querySelector('h3').textContent = chapter.title;
      photoDialog.querySelector('[data-large-atlas-image]').innerHTML = photo(chapter.image);
      photoDialog.showModal();
    });
    photoDialog.querySelector('[data-close-atlas-image]').addEventListener('click', () => photoDialog.close());
  }
  const previous = find('#book-prev');
  const next = find('#book-next');
  const reading = find('#book-reading');
  const turn = find('#book-turn');
  const hintControls = find('#hint-controls');
  const quiz = find('#quiz');
  const chapterButtons = [...root.querySelectorAll('[data-chapter]')];
  const activityAnswers = new Map();
  const atlasIndex = chapters.findIndex(chapter => chapter.atlas);
  const atlas = atlases[item.id];
  const progressKey = item.id === 'heritage-photos' ? 'kyoto-photo-atlas-viewed' : `kyoto-photo-atlas-viewed:${item.id}`;
  const viewed = new Set();
  if (atlasIndex >= 0) {
    try {
      for (const key of JSON.parse(localStorage.getItem(progressKey) || '[]')) {
        if (Object.hasOwn(atlas.notes,key)) viewed.add(key);
      }
    } catch {}
  }
  let selectedPlace = null;
  let selectedClue = null;
  let selectedCapitalSite = null;
  const exploredClues = new Set();
  let capitalRevealed = false;
  let current = 0;
  let readingPart = 0;
  let partBeforeQuiz = 0;
  let questionIndex = 0;
  let quizSession;
  let returnFromHint;
  const quizItems = find('#quiz-items');
  const quizStorageKey = `kyoto-quiz:${item.id}`;
  const quizVersion = questions && JSON.stringify(questions.map(([prompt, options, correct]) => [prompt, options, correct]));
  const savedQuiz = questions && readLocalProgress(quizStorageKey);
  const pager = tabletSelection ? createReadingPager(page, updateReadingControls) : null;
  const compactMap = pager && matchMedia('(max-width: 430px) and (max-height: 690px), (orientation: landscape) and (max-height: 460px)');
  compactMap?.addEventListener('change', () => {
    if (!reading.hidden && hintControls.hidden && chapters[current].mapClues) showChapter(current, false, null, 0, readingPart);
  });

  function rememberReading(inQuiz, updateUrl = true) {
    if (!isLesson) return;
    const part = inQuiz ? partBeforeQuiz : readingPart;
    writeLocalProgress(chapterStorageKey, {lesson:item.id, page:current + 1, part, quiz:inQuiz});
    if (!updateUrl) return;
    const url = new URL(location.href);
    url.searchParams.delete('photo');
    if (inQuiz) url.searchParams.set('view', 'quiz');
    else url.searchParams.delete('view');
    url.searchParams.set('page', current + 1);
    if (part > 0) url.searchParams.set('part', part);
    else url.searchParams.delete('part');
    history.replaceState(history.state, '', url);
  }

  function displayTurningPage(leaf, offset) {
    page.querySelector(':scope > .page-leaf')?.remove();
    if (!leaf) return;
    page.append(leaf);
    if (pager) leaf.querySelector('.book-prose').scrollLeft = offset;
    if (tabletSelection) playPaperTurn(leaf, page.dataset.turn);
  }

  function turnReadingPart(direction) {
    let leaf;
    let offset;
    if (!pager?.turn(direction, () => {
      offset = find('.book-prose').scrollLeft;
      leaf = captureTurningPage(page, direction);
    })) return false;
    page.dataset.turn = direction < 0 ? 'back' : 'forward';
    displayTurningPage(leaf, offset);
    rememberReading(false);
    return true;
  }

  function updateReadingControls(part = 0, count = 1) {
    readingPart = part;
    const extra = count > 1 ? `（続き ${part + 1} / ${count}）` : '';
    const position = find('#book-position');
    position.textContent = tabletSelection ? `${current + 1} / ${chapters.length}` : `${current + 1} / ${chapters.length} ページ${extra}`;
    if (tabletSelection && extra) {
      const detail = document.createElement('small');
      detail.textContent = extra;
      position.append(detail);
    }
    previous.disabled = current === 0 && part === 0;
    const finished = current === chapters.length - 1 && part === count - 1;
    next.textContent = finished ? (isLesson ? 'クイズタイムを開く' : item.returnTitle || 'コラム一覧に戻る') : '次のページ';
  }

  function showChapter(index, moveFocus = true, hint = null, direction = 0, initialPart = 0) {
    current = index;
    const chapter = chapters[index];
    if (chapter.atlasPhoto && !hint && !viewed.has(chapter.atlasPhoto)) {
      viewed.add(chapter.atlasPhoto);
      try { localStorage.setItem(progressKey, JSON.stringify([...viewed])); } catch {}
    }
    if (quiz) quiz.hidden = true;
    reading.hidden = false;
    turn.hidden = Boolean(hint);
    hintControls.hidden = !hint;
    chapterButtons.forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });

    const background = chapter.image ? ` style="--book-image:url(${assetPath(chapter.image)})"` : '';
    const besideMap = tabletSelection && chapter.mapClues && !compactMap.matches;
    const illustrated = chapter.image || besideMap;
    const oldProseOffset = find('.book-prose')?.scrollLeft || 0;
    const leaf = captureTurningPage(page, direction);
    page.dataset.turn = direction < 0 ? 'back' : direction > 0 ? 'forward' : '';
    page.innerHTML = `
      <section class="book-sheet ${illustrated ? 'book-illustrated' : ''} ${wideMapImages.has(chapter.image) ? 'book-wide-map' : ''} ${chapter.image === 'daigo-pagoda' ? 'book-tall-photo' : ''}" aria-labelledby="book-heading"${background}>
        ${chapter.image ? `<div class="book-visual">${figure(chapter.image, chapter.caption, Boolean(chapter.atlasPhoto))}</div>` : ''}
        ${besideMap ? '<div class="book-visual tablet-capital-pane"></div>' : ''}
        <div class="book-prose">
          <h2 id="book-heading" tabindex="-1">${esc(chapter.title)}</h2>
          ${chapter.html}
          ${chapter.atlas ? atlasMarkup(atlas,viewed,selectedPlace) : ''}
          ${chapter.mapClues ? capitalMapMarkup(chapter.mapClues) : ''}
          ${chapter.activity !== undefined ? (hint
            ? paragraphs([activities[chapter.activity].question[3]], keywords)
            : '<div class="book-activity"></div>') : ''}
        </div>
      </section>`;

    if (besideMap) {
      const map = find('.capital-map');
      const caption = map.nextElementSibling;
      const stage = document.createElement('div');
      stage.className = 'tablet-map-stage';
      stage.append(map);
      find('.tablet-capital-pane').append(stage, caption, find('.capital-clues'), find('.capital-check'));
    }
    if (tabletSelection && !illustrated && !chapter.mapClues) {
      const map = find('.book-prose > .capital-map, .book-prose .atlas-map');
      const figures = [...page.querySelectorAll('.book-prose .material-photos > figure, .book-prose .material-crop, .book-prose .book-comparison figure')];
      if (map || figures.length) {
        const visual = document.createElement('div');
        visual.className = 'book-visual book-visual-material';
        const sheet = find('.book-sheet');
        sheet.classList.add('book-illustrated');
        sheet.prepend(visual);
        if (map) {
          const caption = map.nextElementSibling;
          visual.append(map, caption);
        } else {
          visual.append(...figures);
        }
      }
    }
    if (chapter.mapClues) showMapClue();
    if (pager) {
      const prose = find('.book-prose');
      const heading = find('#book-heading');
      const copy = document.createElement('div');
      copy.className = 'book-reading-copy';
      prose.before(copy);
      copy.append(heading);
      if (chapter.mapClues) {
        heading.classList.add('sr-only');
        copy.append(find('.capital-question'));
      }
      copy.append(prose);
      let proseParagraphs = 0;
      for (const element of prose.children) {
        const text = element.matches('p, .lesson-takeaway');
        if (!text) proseParagraphs = 0;
        else if (++proseParagraphs > 2) {
          element.classList.add('book-text-break');
          proseParagraphs = 1;
        }
      }
    }
    if (pageCredits) {
      pageCredits.replaceChildren();
      collectPageCredits();
    }
    if (!hint && chapter.activity !== undefined) {
      if (!activityAnswers.has(chapter.activity)) {
        const answer = document.createElement('div');
        mountQuiz(answer, [activities[chapter.activity].question], {
          practice:true,
          onHint: (target, button) => followHint(target, () => {
            showChapter(index, false);
            button.focus();
          })
        });
        activityAnswers.set(chapter.activity, answer);
      }
      find('.book-activity').append(activityAnswers.get(chapter.activity));
    }
    updateReadingControls();
    pager?.mount(find('.book-prose'), initialPart);
    displayTurningPage(leaf, oldProseOffset);
    if (hint) highlightPassage(hint);
    else {
      rememberReading(false, moveFocus);
      if (moveFocus) find('#book-heading').focus({preventScroll:tabletSelection});
    }
  }

  function showMapClue() {
    const clue = chapters[current].mapClues[selectedClue];
    const siteIndex = capitalSites.findIndex(site => site.id === selectedCapitalSite);
    const terrain = capitalTerrain[siteIndex];
    const map = find('.capital-map');
    map.dataset.clue = selectedClue ?? '';
    const contrast = capitalAnswer.querySelector('[data-capital-contrast]');
    contrast.hidden = siteIndex < 0 || selectedCapitalSite === actualCapital.id;
    contrast.textContent = contrast.hidden ? '' : `選んだのは${selectedCapitalSite}「${capitalSites[siteIndex].label}」。`;
    page.querySelectorAll('[data-map-clue]').forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.mapClue) === selectedClue));
    });
    find('.capital-observation').innerHTML = clue
      ? `<p><strong>都をつくるのに役立つこと</strong> ${esc(clue.benefit)}</p>
         <p><strong>気をつけたいこと</strong> ${esc(clue.tradeoff)}</p>${terrain ? `<p><strong>候補${selectedCapitalSite}を地図で見る</strong> ${esc(terrain[selectedClue])}</p>` : ''}`
      : '<p>川・平地・山のボタンを押すと、場所を選ぶ手がかりが読めるよ。</p>';
    const confirm = find('[data-map-reveal]');
    const ready = exploredClues.size === chapters[current].mapClues.length;
    const prediction = capitalSites.find(site => site.id === selectedCapitalSite);
    confirm.disabled = !ready || !prediction;
    confirm.textContent = capitalRevealed ? '平安京の地図をもう一度見る' : '平安京の場所を確認する';
    page.querySelectorAll('[data-capital-site]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.capitalSite === selectedCapitalSite));
      button.disabled = capitalRevealed;
      button.hidden = capitalRevealed && button.dataset.capitalSite === actualCapital.id;
    });
    const selection = prediction ? `選んだ場所は ${prediction.id}「${prediction.label}」。` : '地図で候補①〜⑤から一つ選ぼう。';
    const remaining = chapters[current].mapClues.length - exploredClues.size;
    find('.capital-count').textContent = selection + (capitalRevealed
      ? `実際の平安京は ${actualCapital.id}。`
      : remaining ? `あと${remaining}つの手がかりを読むと答えを確認できるよ。` : '');
    find('.capital-location').hidden = !capitalRevealed;
    find('.nagaoka-location').hidden = !capitalRevealed;
  }

  function highlightPassage(excerpt) {
    const prose = find('.book-prose');
    const paragraph = [...prose.querySelectorAll('p')].find(node => node.textContent.includes(excerpt));
    if (!paragraph) {
      find('#book-heading').focus();
      return;
    }
    const explanation = paragraph.closest('details');
    if (explanation) explanation.open = true;
    const text = paragraph.textContent;
    const start = text.indexOf(excerpt);
    const mark = document.createElement('mark');
    mark.className = 'hint-passage';
    mark.textContent = excerpt;
    mark.tabIndex = -1;
    paragraph.innerHTML = emphasize(text.slice(0, start), keywords);
    paragraph.append(mark);
    mark.insertAdjacentHTML('afterend', emphasize(text.slice(start + excerpt.length), keywords));
    prose.classList.add('hint-prose');
    pager?.reveal(mark);
    mark.focus({preventScroll:tabletSelection});
  }

  function followHint([title, excerpt], goBack) {
    const index = chapters.findIndex(chapter => chapter.title === title);
    if (index < 0) return;
    returnFromHint = goBack;
    showChapter(index, false, excerpt);
  }

  function mountConfirmationQuiz(progress) {
    return mountQuiz(quizItems, questions, {
      progress,
      onHint(target, button) {
        const readingPage = current;
        saveQuizProgress();
        followHint(target, () => {
          chapterButtons[current]?.removeAttribute('aria-current');
          current = readingPage;
          openQuiz(false, true);
          button.focus();
        });
      }
    });
  }

  function saveQuizProgress() {
    writeLocalProgress(quizStorageKey, {version:quizVersion, question:questionIndex, ...quizSession.getProgress()});
  }

  function showQuestion(index, moveFocus = true) {
    questionIndex = index;
    find('#quiz-review').hidden = true;
    const {cards} = quizSession;
    cards.forEach((card, i) => { card.hidden = i !== index; });
    find('#quiz-position').textContent = `${index + 1} / ${cards.length} 問`;
    find('#quiz-prev').disabled = index === 0;
    updateQuizNext();
    saveQuizProgress();
    if (moveFocus) cards[index].querySelector('h3').focus();
  }

  function updateQuizNext() {
    const finalQuestion = questionIndex === questions.length - 1;
    const button = find('#quiz-next');
    button.textContent = finalQuestion ? '結果を見る' : '次の問題';
    button.disabled = !quizSession.hasAnswer(questionIndex) ||
      (finalQuestion && questions.some((_, index) => !quizSession.hasAnswer(index)));
  }

  function openQuiz(moveFocus = true, resumeHint = false) {
    if (!resumeHint) partBeforeQuiz = readingPart;
    reading.hidden = true;
    quiz.hidden = false;
    chapterButtons[current]?.removeAttribute('aria-current');
    if (!quizSession) {
      const progress = savedQuiz?.version === quizVersion ? savedQuiz : null;
      quizSession = mountConfirmationQuiz(progress);
      const index = progress?.question;
      if (Number.isInteger(index) && index >= 0 && index < questions.length) questionIndex = index;
    }
    rememberReading(true);
    showQuestion(questionIndex, false);
    if (moveFocus) find('#quiz-title').focus();
  }

  chapterButtons.forEach((button, index) => button.addEventListener('click', () => {
    returnFromHint = null;
    showChapter(index, true, null, Math.sign(index - current));
  }));
  find('#hint-return').addEventListener('click', () => {
    const goBack = returnFromHint;
    returnFromHint = null;
    goBack?.();
  });
  capitalAnswer?.querySelector('[data-map-reset]').addEventListener('click', () => {
    capitalRevealed = false;
    selectedCapitalSite = null;
    selectedClue = null;
    exploredClues.clear();
    capitalAnswer.close();
    showMapClue();
    pager?.refresh();
    const pin = find('[data-capital-site]');
    pager?.reveal(pin);
    pin.focus({preventScroll:tabletSelection});
  });
  if (capitalAnswer) page.addEventListener('click', event => {
    const button = event.target.closest('[data-map-clue], [data-capital-site], [data-map-reveal]');
    if (!button || button.disabled) return;
    const reveal = button.hasAttribute('data-map-reveal');
    if (reveal) capitalRevealed = true;
    else if (button.dataset.capitalSite) {
      selectedCapitalSite = button.dataset.capitalSite;
    } else {
      selectedClue = Number(button.dataset.mapClue);
      exploredClues.add(selectedClue);
    }
    showMapClue();
    pager?.refresh();
    if (reveal) {
      capitalAnswer.showModal();
      find('#capital-answer-title').focus({preventScroll:true});
    }
  });
  if (atlasIndex >= 0) page.addEventListener('click', event => {
    const button = event.target.closest('button[data-place], button[data-photo], button[data-atlas], button[data-atlas-location]');
    if (!button) return;
    if (button.dataset.photo) {
      const index = chapters.findIndex(chapter => chapter.atlasPhoto === button.dataset.photo);
      showChapter(index);
    } else if (button.hasAttribute('data-atlas-location')) {
      const key = chapters[current].atlasPhoto;
      selectedPlace = atlas.places.findIndex(place => place.photos.includes(key));
      showChapter(atlasIndex);
    } else if (button.hasAttribute('data-atlas')) {
      showChapter(atlasIndex);
    } else {
      const chosen = button.dataset.place;
      selectedPlace = chosen === 'all' || selectedPlace === Number(chosen) ? null : Number(chosen);
      showChapter(atlasIndex, false);
      (page.querySelector(`[data-place="${chosen}"]`) || page.querySelector('[data-photo]')).focus();
    }
  });
  function turnBookPage(direction) {
    if (turn.hidden) return false;
    if (turnReadingPart(direction)) return true;
    const index = current + direction;
    if (index < 0 || index >= chapters.length) return false;
    showChapter(index, true, null, direction, pager && direction < 0 ? Infinity : 0);
    return true;
  }

  bindPageSwipe(page, turnBookPage);
  previous.addEventListener('click', () => turnBookPage(-1));
  next.addEventListener('click', () => {
    if (turnBookPage(1)) return;
    if (isLesson) openQuiz();
    else location.href = item.returnLink || '?columns';
  });
  if (quiz) {
    const result = find('#quiz-result');
    const review = find('#quiz-review');
    const reviewDialog = find('#tablet-review-dialog');
    const reviewOpen = find('#tablet-review-open');
    reviewOpen?.addEventListener('click', () => {
      review.hidden = false;
      reviewDialog.showModal();
    });
    const canShowResults = () => questionIndex === questions.length - 1 &&
      questions.every((_, index) => quizSession.hasAnswer(index));
    function showResults() {
      if (result.open || !canShowResults()) return;
      const {correct, missed, hints} = quizSession.showScore();
      const perfect = correct === questions.length && hints === 0;
      result.classList.toggle('perfect-result', perfect);
      result.querySelector('.result-celebration').hidden = !perfect;
      find('#quiz-result-title').textContent = perfect ? 'おめでとう！ ヒントなしで全問正解！' : 'クイズの結果';
      find('#quiz-result-score').textContent = `${correct} / ${questions.length} 問`;
      find('#quiz-result-hints').textContent = `${hints} 問`;
      find('#quiz-result-message').textContent = perfect
        ? 'すごい！ 読み取ったことを、自分の力で全部答えられました。'
        : correct === questions.length
          ? '全問正解！ ヒントも活用して、本文の手がかりを答えにつなげられました。'
          : 'おつかれさま。気になった問題は、閉じてから本文の手がかりを読み返せます。';
      review.hidden = false;
      if (reviewOpen) reviewOpen.hidden = false;
      review.innerHTML = missed.length
        ? `<h3>本文でもう一度確かめる</h3><ul>${missed.map(index => `<li><button type="button" class="plain" data-review-question="${index}">問${index + 1}　${esc(questions[index][0])}</button></li>`).join('')}</ul>`
        : '<p>全問正解。気になったところは、目次から読み返せます。</p>';
      result.showModal();
    }
    find('#quiz-prev').addEventListener('click', () => showQuestion(questionIndex - 1));
    quizItems.addEventListener('answerchange', () => {
      review.hidden = true;
      if (reviewOpen) reviewOpen.hidden = true;
      updateQuizNext();
      saveQuizProgress();
    });
    find('#quiz-next').addEventListener('click', () => {
      if (questionIndex === questions.length - 1) showResults();
      else showQuestion(questionIndex + 1);
    });
    find('#quiz-review').addEventListener('click', event => {
      const button = event.target.closest('[data-review-question]');
      if (!button) return;
      const index = Number(button.dataset.reviewQuestion);
      const readingPage = current;
      if (reviewDialog?.open) reviewDialog.close();
      followHint(questions[index][4], () => {
        chapterButtons[current]?.removeAttribute('aria-current');
        current = readingPage;
        reading.hidden = true;
        quiz.hidden = false;
        if (reviewDialog) reviewDialog.showModal();
        button.focus();
      });
    });
    find('#quiz-return').addEventListener('click', () => showChapter(current, true, null, 0, partBeforeQuiz));
    find('#retry').addEventListener('click', () => {
      if (reviewOpen) reviewOpen.hidden = true;
      quizSession = mountConfirmationQuiz();
      showQuestion(0);
    });
  }
  const photoPage = chapters.findIndex(chapter => chapter.atlasPhoto && chapter.atlasPhoto === params.get('photo'));
  const fieldPage = params.get('view') === 'field' ? chapters.findIndex(chapter => chapter.field) : -1;
  const sharedPage = Number(params.get('page')) - 1;
  const start = Number.isInteger(sharedPage) && sharedPage >= 0 && sharedPage < chapters.length ? sharedPage : 0;
  const part = Number(params.get('part'));
  showChapter(photoPage >= 0 ? photoPage : fieldPage >= 0 ? fieldPage : start,
    false, null, 0, Number.isSafeInteger(part) && part > 0 ? part : 0);
  if (isLesson && params.get('view') === 'quiz') openQuiz(false);
}

function placeChapter(id, keywords) {
  const [title, ...text] = placeGuides[id];
  return {title, html: paragraphs(text, keywords)};
}

async function renderLesson(id) {
  const item = lessons.find(lesson => lesson.id === id);
  if (!item?.format) return renderMissing();
  const {default:data} = await import(`./content/${item.id}.js`);
  const opening = lessonMaterials[id]?.opening;
  const chapters = [{
    title:'はじめに',
    image:opening?.photosOnly ? undefined : data.image || item.image,
    caption:data.caption,
    html:paragraphs([data.intro], data.keywords)
  }];
  if (data.mapClues) {
    chapters[0] = {
      title:'はじめに',
      mapClues:data.mapClues,
      html:`<h3 class="capital-question">自分ならどこに都をつくる？</h3>${paragraphs([data.intro], data.keywords)}`
    };
  }
  if (data.atlas) {
    chapters[0] = {title:'地図と写真一覧',atlas:true,html:paragraphs([data.intro], data.keywords)};
  }
  chapters[0].html += materialMarkup(opening);
  if (data.comparison) {
    chapters.push({title:'八坂の塔を見比べる',html:comparisonPage(data.comparison, data.keywords)});
  }
  data.activities?.forEach(({image,title}, activity) => {
    chapters.push({title,image,activity,html:''});
  });
  data.sections.forEach(([title, ...text], index) => {
    const material = index === data.sections.length - 1 && data.extraPhoto;
    const timeline = data.timeline?.section === index
      ? `<ol class="book-timeline" aria-label="年表">${data.timeline.entries.map(([date, event]) => `<li><strong>${esc(date)}</strong><span>${esc(event)}</span></li>`).join('')}</ol><p class="atlas-caption">${esc(data.timeline.note)}</p>`
      : '';
    const resources = lessonMaterials[id]?.[index];
    const compareCapitals = id === 'capital' && index === 0;
    const chapterPhoto = resources?.photosOnly || compareCapitals ? undefined : resources?.image || material?.image || data.image || item.image;
    chapters.push({title,image:chapterPhoto,caption:resources?.caption || material?.caption,html:paragraphs(text, data.keywords) + timeline +
      materialMarkup(resources) + (compareCapitals ? capitalComparisonMap() + `<p>${nagaokaLink}</p>` : '')});
  });
  if (data.atlas) {
    for (const [image, note] of Object.entries(atlases[id].notes)) {
      const slide = data.slides.find(entry => entry.image === image);
      const {title = note.name, text = note.text} = slide || {};
      chapters.push({title,image:note.image || image,atlasPhoto:image,html:`<p class="atlas-photo-kind">${photoCategory(note)}</p><p class="photo-question">${esc(note.prompt)}</p>${note.appeal ? `<div class="atlas-observation">
        ${photoWatch(note)}
        <aside class="atlas-fact"><strong>豆知識</strong> ${esc(note.fact)}</aside>
        ${paragraphs([text], data.keywords)}</div>` : `<details class="photo-explanation">
        <summary>写真の見どころと理由を読む</summary>
        ${photoWatch(note)}${paragraphs([text], data.keywords)}<p><strong>豆知識</strong> ${esc(note.fact)}</p>
      </details>`}${photoTrail(image, note)}`});
    }
  } else {
    data.slides?.forEach(({image,title,text}) => {
      chapters.push({title,image,html:paragraphs([text], data.keywords)});
    });
  }
  chapters.push(placeChapter(id, data.keywords));
  const related = (data.relatedColumns || []).map(id => columns.find(column => column.id === id));
  const relatedLinks = related.length ? `<div class="column-photo-links">${related.map(column =>
    `<a class="text-link" href="?column=${column.id}">関連コラム「${esc(column.title)}」</a>`).join('')}</div>` : '';
  const look = Array.isArray(data.look) ? data.look : [data.look];
  const takeaway = data.takeaway ? `<aside class="lesson-takeaway">
    <h3>ここまでで分かったこと</h3>${paragraphs([data.takeaway], data.keywords)}
  </aside>` : '';
  const theme = themes[item.id];
  const themePrompt = theme ? `<aside class="theme-guide theme-prompt"><h3>自分のテーマを見つける</h3><p>${esc(theme.angles)}</p></aside>` : '';
  const fieldLinks = (data.lookLinks || []).map(([label, url]) => `<a class="text-link" href="${esc(url)}">${esc(label)}</a>`).join('');
  chapters.push({title:'現地で見るなら',field:true,image:data.lookImage || data.extraPhoto?.image || item.image,caption:data.lookCaption,
    html:takeaway + paragraphs(look, data.keywords) + themePrompt + (fieldLinks ? `<div class="column-photo-links">${fieldLinks}</div>` : '') + relatedLinks});
  mountBook(item, 'lesson', chapters, {sources:data.sources, questions:data.quiz, activities:data.activities, keywords:data.keywords});
}

function renderColumnLibrary() {
  document.title = `コラム一覧 | ${siteTitle}`;
  root.innerHTML = `<section class="wrap column-library" aria-labelledby="column-library-title">
    <div class="breadcrumbs"><a class="text-link" href="./">トップページに戻る</a></div>
    <p class="kicker">コラム · 全${columns.length}本</p>
    <h1 id="column-library-title">そもそも、なんで？</h1>
    <ol class="column-library-list">${columns.map((item,index) => `<li><a href="?column=${item.id}">
      <span class="column-issue">${String(index+1).padStart(2,'0')}</span>
      <span class="column-library-title">${esc(item.title)}</span>
      <span class="meta">${esc(item.minutes)}</span>
    </a></li>`).join('')}</ol>
  </section>`;
}

async function renderSubcolumn(id) {
  if (id !== 'nagaoka-kyo') return renderMissing();
  const {default:entry} = await import('./content/nagaoka-kyo.js');
  const chapters = [
    {title:'地図で二つの都を見る',html:paragraphs([entry.intro], ['長岡京','平安京']) + capitalComparisonMap()},
    ...entry.sections.map(([title, ...text]) => ({title,html:paragraphs(text, ['長岡京','洪水','794年'])}))
  ];
  mountBook({...entry,id,minutes:'2〜3分'}, 'column', chapters, {sources:entry.sources});
}

async function renderColumn(id) {
  const item = columns.find(column => column.id === id);
  if (!item) return renderMissing();
  const {default:entries} = await import('./content/columns.js');
  const entry = entries[item.id];
  const origin = params.get('from');
  const relatedPhotos = Object.entries(photoNotes).filter(([,note]) => note.column === item.id);
  const primary = relatedPhotos.find(([key]) => key === origin);
  const linkedLesson = lessons.find(lesson => lesson.id === item.lesson);
  const lessonLink = linkedLesson ? `<a class="text-link" href="?lesson=${linkedLesson.id}">関連教材「${esc(linkedLesson.title)}」</a>` : '';
  const links = (primary ? [primary, ...relatedPhotos.filter(photo => photo !== primary)] : relatedPhotos)
    .map(([key,note]) => `<a class="text-link" href="${photoUrl(key)}">写真図鑑で${esc(note.name)}を見る</a>`).join('');

  const chapters = [
    {title:'はじめに',image:item.image,html:paragraphs([entry.intro], entry.keywords) + materialMarkup(columnMaterials[item.id]) + `<div class="column-photo-links">${links}${lessonLink}</div>`},
    ...entry.sections.map(([title, ...text]) => ({title,image:item.image,html:paragraphs(text, entry.keywords)})),
    placeChapter(id, entry.keywords)
  ];
  mountBook(item, 'column', chapters, {sources:entry.sources});
}

async function renderCredits() {
  const response = await fetch(`${sharedPath}content/credits.json`);
  if (!response.ok) throw new Error('写真の出典を読み込めませんでした。');
  const credits = await response.json();
  document.title = `写真・資料の出典 | ${siteTitle}`;
  root.innerHTML = `<article class="article"><div class="breadcrumbs"><a class="text-link" href="./">トップページに戻る</a></div><h1>写真・資料の出典</h1>
    <p>写真はWeb向けに縮小し、WebPに変換しています。一部の表示では枠に合わせてトリミングしています。このサイトで掲載する写真にも、各写真に記載したライセンスが適用されます。</p>
    <ul class="credit-list">${Object.entries(credits).map(([key,credit]) => `<li id="${esc(key)}"><strong>${esc(images[key])}</strong><br><a class="text-link" href="${esc(credit.url)}">${esc(credit.label || credit.title.replaceAll('_', ' '))}</a> · ${esc(credit.author)} · ${credit.licenseUrl ? `<a class="text-link" href="${esc(credit.licenseUrl)}">${esc(credit.license)}</a>` : esc(credit.license)}</li>`).join('')}</ul></article>`;
}

function renderMissing(message = '指定されたページは見つかりませんでした。') {
  root.innerHTML = `<article class="article"><h1>${esc(message)}</h1><p><a class="text-link" href="./">トップページに戻る</a></p></article>`;
}

try {
  const selection = tabletSelection ? await import('./selection.js') : null;
  selection?.setSelectionBackLink(params);
  if (params.has('lesson')) await renderLesson(params.get('lesson'));
  else if (params.has('subcolumn')) await renderSubcolumn(params.get('subcolumn'));
  else if (params.has('column')) await renderColumn(params.get('column'));
  else if (params.has('columns') && !selection) renderColumnLibrary();
  else if (params.has('credits')) await renderCredits();
  else if (selection) selection.renderSelection(root, {params, assetPath, esc, aboutText, siteTitle, homeCopy, resumeLink});
  else {
    renderHome();
    if (params.has('world-heritage')) window.history.replaceState(null, '', './#world-heritage');
  }
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView?.();
} catch (error) {
  console.error(error);
  renderMissing('ページを読み込めませんでした。');
}
