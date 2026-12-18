const turnDuration = 520;

export function playPaperTurn(leaf, direction) {
  const mirror = direction === 'back' ? 'translate(1 0) scale(-1 1)' : '';
  leaf.insertAdjacentHTML('beforeend', `<svg class="page-leaf-fold" viewBox="0 0 1 1" preserveAspectRatio="none">
    <defs>
      <clipPath id="reading-paper-clip" clipPathUnits="objectBoundingBox">
        <path transform="${mirror}"/>
      </clipPath>
      <linearGradient id="reading-paper-shadow">
        <stop stop-color="#59452d" stop-opacity=".27"/>
        <stop offset="1" stop-color="#59452d" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="reading-paper-back" x1=".04" y1=".62" x2=".92" y2=".42">
        <stop stop-color="#fffdf8"/>
        <stop offset=".36" stop-color="#f9f3e8"/>
        <stop offset=".76" stop-color="#e4dac9"/>
        <stop offset="1" stop-color="#f6eee0"/>
      </linearGradient>
    </defs>
    <g transform="${mirror}">
      <path class="page-leaf-shadow" fill="url(#reading-paper-shadow)"/>
      <path class="page-leaf-curl" fill="url(#reading-paper-back)" stroke="#c8b99f" stroke-width=".65" vector-effect="non-scaling-stroke"/>
    </g>
  </svg>`);

  const clip = leaf.querySelector('clipPath path');
  const shadow = leaf.querySelector('.page-leaf-shadow');
  const curl = leaf.querySelector('.page-leaf-curl');
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const start = performance.now();

  function drawFrame(time) {
    if (!leaf.isConnected) return;
    const progress = Math.max(0, (time - start) / turnDuration);
    if (progress >= 1 || !motion.matches) {
      leaf.remove();
      return;
    }

    // The lower corner lifts first. The curved edge travels toward the spine
    // while the loose edge folds back across the part of the sheet still lying flat.
    const sweep = progress * progress * (2.75 - 1.75 * progress);
    const bow = Math.sin(Math.PI * progress);
    const edge = 1 - 1.03 * sweep;
    const top = edge + .055 * bow;
    const upper = edge + .09 * bow;
    const lower = edge - .04 * bow;
    const bottom = edge - .165 * bow;
    const spread = .22 * bow;
    const shade = .12 * bow;
    const crease = `C ${upper} .25 ${lower} .74 ${bottom} 1`;

    clip.setAttribute('d', `M 0 0 H ${top} ${crease} H 0 Z`);
    shadow.setAttribute('d', `M ${top} 0 ${crease} h ${shade} C ${lower + shade} .74 ${upper + shade} .25 ${top + shade * .6} 0 Z`);
    curl.setAttribute('d', `M ${top} 0 ${crease} Q ${bottom - spread * .55} 1 ${bottom - spread} ${1 - .1 * bow}
      C ${lower - spread} ${.71 - .08 * bow} ${upper - spread * .65} .25 ${top - spread * .42} ${.047 * bow}
      Q ${top - spread * .27} ${.009 * bow} ${top} 0 Z`);
    requestAnimationFrame(drawFrame);
  }

  drawFrame(start);
}
