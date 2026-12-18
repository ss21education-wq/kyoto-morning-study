// The preview reads the same HTML in horizontal columns. A column is one view
// of the open chapter, so links, maps and quiz hints keep their original state.
export function createReadingPager(page, onChange) {
  let prose;
  let frame;
  let part = 0;
  let count = 1;

  function layout() {
    if (!prose?.clientWidth || !prose.clientHeight) return;
    count = Math.max(1, Math.ceil((prose.scrollWidth - 2) / prose.clientWidth));
    part = Math.min(part, count - 1);
    prose.scrollLeft = part * prose.clientWidth;
    onChange(part, count);
  }

  function schedule() {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = null;
      layout();
    });
  }

  function reveal(element) {
    if (!prose?.clientWidth || !element || !prose.contains(element)) return;
    const bounds = element.getClientRects()[0];
    if (!bounds) return;
    const left = bounds.left - prose.getBoundingClientRect().left + prose.scrollLeft;
    part = Math.max(0, Math.floor((left + 1) / prose.clientWidth));
    layout();
  }

  if (window.ResizeObserver) new ResizeObserver(schedule).observe(page);
  page.addEventListener('load', schedule, true);
  page.addEventListener('toggle', schedule, true);
  page.addEventListener('focusin', event => reveal(event.target));

  return {
    mount(element, initialPart = 0) {
      prose = element;
      part = initialPart;
      count = 1;
      layout();
      schedule();
    },
    turn(direction, beforeTurn) {
      layout();
      const target = part + direction;
      if (!prose?.clientWidth || target < 0 || target >= count) return false;
      beforeTurn?.();
      part = target;
      layout();
      return true;
    },
    refresh:layout,
    reveal
  };
}
