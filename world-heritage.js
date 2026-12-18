import { heritagePhotos, worldHeritage } from './content/world-heritage.js';
import { images } from './content/catalog.js';

const regions = ['全域','京都市','宇治市','大津市'];
const unesco = 'https://whc.unesco.org/en/list/688/maps/';
const siteNotes = {
  jisho:['銀閣寺の案内','https://www.shokoku-ji.jp/ginkakuji/'],
  hongan:['西本願寺「境内と建造物」','https://www.hongwanji.kyoto/see/keidai.html']
};

// The numbered labels are separated in dense areas. Lines point back to the
// representative position from the UNESCO component maps.
const labelOffsets = {
  ninna:[-17,17], ryoan:[4,-24], rokuon:[21,6], toji:[-3,18],
  hongan:[-21,-1], byodo:[-24,13], ujigami:[22,-9]
};

function sitePins() {
  return worldHeritage.map(site => {
    const x = Math.round((site.lng - 135.64) * 392 / .24);
    const y = Math.round((35.09 - site.lat) * 400 / .22);
    const [dx,dy] = labelOffsets[site.id] || [0,0];
    return `<g class="wh-pin" data-wh-pin="${site.id}" role="button" tabindex="0"
      aria-label="${site.number}. ${site.name}" aria-pressed="false">
      <line class="wh-pin-leader" x1="${x}" y1="${y}" x2="${x+dx}" y2="${y+dy}" />
      <circle class="wh-pin-dot" cx="${x}" cy="${y}" r="3" />
      <circle class="wh-pin-face" cx="${x+dx}" cy="${y+dy}" r="13" />
      <text class="wh-pin-number" x="${x+dx}" y="${y+dy+5}" text-anchor="middle">${site.number}</text>
    </g>`;
  }).join('');
}

function simplifiedMap() {
  return `<svg class="wh-map" viewBox="0 0 392 400" role="group" aria-label="世界遺産17か所の見取り図">
    <g aria-hidden="true">
      <rect width="392" height="400" fill="#f2eee2" />
      <path d="M0 0H279L252 22 226 28 201 16 178 34 161 47 123 54 110 72 85 85 63 108 45 147 44 173 19 205 0 201Z" fill="#dce8d5" />
      <path d="M392 0H303L298 25 317 47 312 79 291 112 296 145 282 177 302 204 326 217 335 249 360 271 365 306 392 322Z" fill="#dce8d5" />
      <path d="M392 0H383L375 25 380 45 372 68 392 82Z" fill="#bcdde4" />
      <path d="M6 56Q23 91 50 124T75 175Q86 218 119 250T158 305M190 2Q194 49 217 80Q210 105 222 130Q225 153 212 180T187 232Q170 262 158 305M392 296Q367 310 351 331T301 345Q280 352 273 362T235 350Q200 323 158 305" fill="none" stroke="#8fb9c7" stroke-width="3" stroke-linecap="round" />
      <path d="M158 305Q144 330 122 356T61 400" fill="none" stroke="#8fb9c7" stroke-width="4" />
      <g class="wh-map-label">
        <text x="130" y="224">京都市街</text><text x="319" y="73">大津</text><text x="277" y="398">宇治</text>
        <text x="347" y="104" class="wh-water-label">琵琶湖</text><text x="227" y="139" class="wh-water-label">鴨川</text>
        <text x="304" y="321" class="wh-water-label">宇治川</text><text x="34" y="230" class="wh-water-label">桂川</text>
        <text x="15" y="24">↑ 北</text>
      </g>
    </g>
    ${sitePins()}
  </svg>`;
}

export function renderWorldHeritage(root, assetPath, {compact = false} = {}) {
  const filters = `<div class="wh-filters" role="group" aria-label="登録地を地域で絞り込む">
      ${regions.map((region,i) => `<button type="button" class="tab" data-region="${i}" aria-pressed="${i===0}">${region}</button>`).join('')}
    </div>`;
  const list = `<ol class="wh-list">${worldHeritage.map(site => `<li>
        <button type="button" data-wh-site="${site.id}" aria-pressed="false">
          <span class="wh-number" aria-hidden="true">${site.number}</span>
          <span>${site.name}<small>${site.city}</small></span>
        </button></li>`).join('')}</ol>`;
  const count = '<span id="wh-count">17か所</span>';
  const source = `<p class="wh-caption">位置の出典 <a class="text-link" href="${unesco}">ユネスコ世界遺産センター</a></p>`;
  const detailsMarkup = '<div id="wh-selection" class="wh-selection" aria-live="polite" hidden></div>';

  root.innerHTML = compact ? `
    <div class="wh-compact-layout">
      <div class="wh-compact-map">${simplifiedMap()}${source}</div>
      <div class="wh-compact-index">
        ${filters}
        <h2>登録地の一覧 ${count}</h2>
        ${list}
      </div>
    </div>
    <dialog class="wh-compact-dialog" aria-labelledby="wh-selected-title">
      <div class="selection-fusuma" aria-hidden="true"></div>
      <form method="dialog"><button class="plain" type="submit" autofocus>閉じる</button></form>
      ${detailsMarkup}
    </dialog>` : `
    <div class="column-head">
      <h2 id="world-heritage-title">京都の世界遺産</h2>
      <p>「古都京都の文化財」17か所。地図の番号か名前を押すと、見どころや写真を見られます。</p>
    </div>
    ${filters}
    ${simplifiedMap()}
    <p class="wh-caption">位置関係を示す見取り図です。番号から出る線の先が登録地の位置です。</p>
    ${detailsMarkup}
    <details class="wh-list-details" open>
      <summary>登録地の一覧 ${count}</summary>
      ${list}
    </details>
    ${source}`;

  const listButtons = [...root.querySelectorAll('[data-wh-site]')];
  const pins = [...root.querySelectorAll('[data-wh-pin]')];
  const regionButtons = [...root.querySelectorAll('[data-region]')];
  const details = root.querySelector('#wh-selection');
  const dialog = root.querySelector('.wh-compact-dialog');
  let selected;
  let region = 0;

  function rememberMap() {
    if (!compact) return;
    const url = new URL(location.href);
    if (region) url.searchParams.set('region', region);
    else url.searchParams.delete('region');
    if (selected) url.searchParams.set('site', selected.id);
    else url.searchParams.delete('site');
    history.replaceState(history.state, '', url);
  }

  function selectSite(id, focus, open = true) {
    selected = worldHeritage.find(site => site.id === id);
    pins.forEach(pin => pin.setAttribute('aria-pressed', String(pin.dataset.whPin === id)));
    listButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.whSite === id)));
    details.hidden = !selected;
    rememberMap();
    if (!selected) return;
    const [image, caption] = heritagePhotos[selected.id] || [];
    const [sourceLabel, sourceUrl] = siteNotes[selected.id] || [];
    const lessonUrl = selected.lesson && new URL(selected.lesson, location.href);
    if (compact && lessonUrl) {
      lessonUrl.searchParams.set('heritageRegion', region);
      lessonUrl.searchParams.set('heritageSite', selected.id);
    }
    details.innerHTML = `<h3${compact ? ' id="wh-selected-title"' : ''} tabindex="-1">${selected.number}. ${selected.name}</h3>
      <p class="wh-reading">${selected.reading} · ${selected.city}</p>
      <p>${selected.note}</p>
      ${image ? `<figure class="wh-photo"><img src="${assetPath(image)}" alt="${images[image]}" loading="lazy" decoding="async">
        <figcaption>${caption} <a class="text-link" href="?credits#${image}">写真の出典</a></figcaption></figure>` : ''}
      ${sourceUrl ? `<p class="wh-caption"><a class="text-link" href="${sourceUrl}">${sourceLabel}</a></p>` : ''}
      ${lessonUrl ? `<a class="text-link" href="${lessonUrl.search.replaceAll('&', '&amp;')}">写真・教材を見る</a>` : ''}`;
    if (!open) return;
    if (dialog && !dialog.open) dialog.showModal();
    if (focus || dialog) details.querySelector('h3').focus();
  }

  function filterSites(index) {
    region = index;
    regionButtons.forEach((item,i) => item.setAttribute('aria-pressed', String(i === index)));
    const shown = index === 0 ? worldHeritage : worldHeritage.filter(site => site.city === regions[index]);
    const ids = new Set(shown.map(site => site.id));
    pins.forEach(pin => {
      const shown = ids.has(pin.dataset.whPin);
      pin.classList.toggle('wh-muted', !shown);
      pin.setAttribute('tabindex', shown ? '0' : '-1');
    });
    listButtons.forEach(item => { item.closest('li').hidden = !ids.has(item.dataset.whSite); });
    root.querySelector('#wh-count').textContent = `${shown.length}か所`;
    if (selected && !ids.has(selected.id)) selectSite(undefined, false);
    else rememberMap();
  }
  if (compact) {
    const initial = new URLSearchParams(location.search);
    const index = Number(initial.get('region'));
    if (Number.isInteger(index) && regions[index]) filterSites(index);
    const site = worldHeritage.find(site => site.id === initial.get('site'));
    if (site && (!region || site.city === regions[region])) selectSite(site.id, false, false);
  }
  regionButtons.forEach((button,index) => button.addEventListener('click', () => filterSites(index)));

  listButtons.forEach(button => button.addEventListener('click', () => {
    selectSite(button.dataset.whSite, true);
  }));
  pins.forEach(pin => {
    pin.addEventListener('click', () => {
      if (!pin.classList.contains('wh-muted')) selectSite(pin.dataset.whPin, false);
    });
    pin.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      selectSite(pin.dataset.whPin, false);
    });
  });
}
