import { columnCoverImages, columns, lessons } from './content/catalog.js';
import nagaoka from './content/nagaoka-kyo.js';
import { renderWorldHeritage } from './world-heritage.js';

const orderedLessons = [...lessons].sort((a,b) => a.number - b.number);
const cardsPerBlock = 7;
const selectionLinks = {
  lessons: '?select=lessons',
  columns: '?select=columns',
  heritage: '?select=heritage',
  about: '?select=about'
};

function selectionScreen(params) {
  if (params.has('columns')) return 'columns';
  const requested = params.get('select');
  if (Object.hasOwn(selectionLinks, requested)) return requested;
  if (params.has('world-heritage') || location.hash === '#world-heritage') return 'heritage';
  if (location.hash === '#lessons') return 'lessons';
  if (location.hash === '#about') return 'about';
  return 'start';
}

function mountSelectionRail(rail, params, items, kind) {
  const blocks = [...rail.children];
  const legacyPage = Number(params.get('listPage'));
  // Older links grouped cards into pages of eight.
  const linked = !location.hash && legacyPage >= 2 && Number.isInteger(legacyPage)
    ? items[(legacyPage - 1) * 8] : undefined;
  const targetId = linked ? `${kind}-${linked.id}` : location.hash.slice(1);
  const stateKey = `${kind}Block`;
  const target = blocks[history.state?.[stateKey]]
    ?? document.getElementById(targetId)?.closest('.selection-rail-block');
  if (target) rail.scrollTo({left: target.offsetLeft, behavior: 'instant'});

  const visibleBlock = () => blocks.findLastIndex(block => block.offsetLeft <= rail.scrollLeft + rail.clientWidth / 2);
  window.addEventListener('pagehide', () => {
    history.replaceState({...history.state, [stateKey]: visibleBlock()}, '');
  });

  rail.addEventListener('keydown', event => {
    if (event.target !== rail || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const { key } = event;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
    event.preventDefault();
    const next = key === 'Home' ? 0 : key === 'End' ? blocks.length - 1 : visibleBlock() + (key === 'ArrowLeft' ? -1 : 1);
    const block = blocks[next];
    if (block) rail.scrollTo({left: block.offsetLeft});
  });
}

export function setSelectionBackLink(params) {
  const back = document.querySelector('#selection-back');
  const lesson = orderedLessons.find(item => item.id === params.get('lesson'));
  const column = columns.find(item => item.id === params.get('column'));
  const previous = document.referrer ? new URL(document.referrer) : null;
  const samePreview = previous?.origin === location.origin && previous.pathname === location.pathname;
  const previousScreen = samePreview ? previous.searchParams.get('select') : null;
  const screen = selectionScreen(params);
  if (lesson) {
    const heritageSite = params.get('heritageSite');
    if (heritageSite || previousScreen === 'heritage') {
      const query = new URLSearchParams({select:'heritage'});
      const region = params.get('heritageRegion') || previous?.searchParams.get('region');
      if (region) query.set('region', region);
      if (heritageSite) query.set('site', heritageSite);
      back.href = `?${query}`;
    } else {
      back.href = `${selectionLinks.lessons}#lesson-${lesson.id}`;
    }
  } else if (column) {
    back.href = `${selectionLinks.columns}#column-${column.id}`;
  } else if (params.get('subcolumn') === 'nagaoka-kyo') {
    back.href = nagaoka.returnLink;
  } else if (params.has('column') || params.has('subcolumn')) {
    back.href = selectionLinks.columns;
  } else if (previousScreen === 'lessons' && (screen === 'columns' || screen === 'heritage')) {
    back.href = selectionLinks.lessons;
  }
  back.hidden = !(params.has('lesson') || params.has('column') || params.has('subcolumn') ||
    params.has('columns') || params.has('credits') || screen !== 'start');
}

export function renderSelection(root, {params, assetPath, esc, aboutText, siteTitle, homeCopy, resumeLink}) {
  const screen = selectionScreen(params);
  const titles = {
    lessons: 'どれを読む？',
    columns: '京都小噺',
    heritage: '世界遺産',
    about: 'このサイトについて'
  };
  const title = titles[screen] ?? siteTitle;
  const heading = `<h1 class="selection-title" id="selection-title">${title}</h1>`;
  const photo = (image, className, lazy = false) => `<img class="${className}" src="${assetPath(image)}" alt="" decoding="async"${lazy ? ' loading="lazy"' : ''}>`;
  const frame = content => `<section class="selection-panel selection-${screen}" aria-labelledby="selection-title">${content}</section>`;

  document.body.classList.add('selection-view');
  document.body.dataset.selectionScreen = screen;
  document.title = screen === 'start' ? siteTitle : `${title} | ${siteTitle}`;
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    if (screen === 'lessons') root.querySelector('.selection-resume').innerHTML = resumeLink();
    document.querySelector('body > .selection-fusuma')?.getAnimations({subtree:true}).forEach(animation => {
      animation.currentTime = 0;
      animation.play();
    });
  });

  if (screen === 'start') {
    root.innerHTML = frame(`<div class="selection-hero">
      <img src="${assetPath('hero')}" alt="" decoding="async" fetchpriority="high">
      <nav class="selection-doors" aria-label="教材メニュー">
        <a class="selection-door selection-door-main" href="${selectionLinks.lessons}" aria-labelledby="selection-primary-label" aria-describedby="selection-primary-detail">
          <div class="selection-hero-copy">
            <p class="kicker">修学旅行の事前学習</p>
            <h1 id="selection-title">${homeCopy.title}</h1>
            <p class="selection-hero-headline">${esc(homeCopy.headline)}</p>
            <p class="selection-hero-lead">${esc(homeCopy.lead)}</p>
          </div>
          ${photo('sakura-branch', 'selection-sakura')}
          <span class="selection-door-copy"><strong id="selection-primary-label">教材を読む</strong><span id="selection-primary-detail">朝の10分・全${lessons.length}回</span></span>
        </a>
        <div class="selection-extras" aria-labelledby="selection-extras-title">
        <p id="selection-extras-title">おまけ</p>
        <a class="selection-door selection-door-columns" href="${selectionLinks.columns}">
          ${photo(columns[0].image, 'selection-door-photo')}
          <span class="selection-door-copy"><strong>${titles.columns}</strong><span>2〜3分のコラム</span></span>
        </a>
        <a class="selection-door selection-door-heritage" href="${selectionLinks.heritage}">
          ${photo('phoenix', 'selection-door-photo')}
          <span class="selection-door-copy"><strong>世界遺産</strong><span>京都の17か所</span></span>
        </a>
        </div>
      </nav>
      <a class="selection-hero-credit" href="?credits#hero">京都・東山 八坂の塔</a>
    </div>`);
    return;
  }

  if (screen === 'lessons' || screen === 'columns') {
    const isLesson = screen === 'lessons';
    const kind = isLesson ? 'lesson' : 'column';
    const items = isLesson ? orderedLessons : columns;
    const blocks = [];
    for (let offset = 0; offset < items.length; offset += cardsPerBlock) {
      const cards = items.slice(offset, offset + cardsPerBlock);
      const first = offset + 1;
      const last = offset + cards.length;
      const range = isLesson ? `第${first}〜${last}回` : `${first}〜${last}本目`;
      blocks.push(`<section class="selection-rail-block" aria-labelledby="${kind}-range-${first}">
        <h2 id="${kind}-range-${first}">${range}</h2>
        <div class="selection-card-grid">
          ${cards.map(item => `<a id="${kind}-${item.id}" class="selection-tile" href="?${kind}=${item.id}">
            ${isLesson ? `<span class="selection-tile-number">第${item.number}回</span>` : ''}
            ${photo(item.image || columnCoverImages[item.id], 'selection-tile-photo', offset > 0)}
            <strong title="${esc(item.title)}">${esc(item.title)}</strong>
          </a>`).join('')}
        </div>
      </section>`);
    }
    root.innerHTML = frame(`<div class="selection-list-heading">
      ${heading}
      <div class="selection-list-actions">
        <p class="selection-swipe-hint" id="selection-swipe-hint">← 左右にスワイプ →</p>
        ${isLesson ? `<span class="selection-resume">${resumeLink()}</span>` : ''}
      </div>
      ${isLesson ? `<nav class="selection-shortcuts" aria-label="ほかの教材を選ぶ">
        <a href="${selectionLinks.columns}">コラム</a>
        <a href="${selectionLinks.heritage}">世界遺産</a>
      </nav>` : ''}
    </div>
    <div class="selection-rail" role="region" aria-label="${isLesson ? '教材一覧' : '京都小噺一覧'}" aria-describedby="selection-swipe-hint" tabindex="0">
      ${blocks.join('')}
    </div>`);
    mountSelectionRail(root.querySelector('.selection-rail'), params, items, kind);
    return;
  }

  if (screen === 'heritage') {
    root.innerHTML = frame(`${heading}<div class="selection-heritage-map" id="world-heritage"></div>`);
    renderWorldHeritage(root.querySelector('#world-heritage'), assetPath, {compact:true});
    return;
  }

  root.innerHTML = frame(`${heading}<div class="selection-about-card" id="about">
    <p>${esc(aboutText)}</p>
    <a class="text-link" href="?credits">写真・資料の出典</a>
  </div>`);
}
