/** One dot in the row: its button, and where it sits. */
export interface Dot {
  el: HTMLElement;
  index: number;
}

/** Puts a row of `n` dots in `root`, each a button the page styles as `.dot`. */
export function row(root: HTMLElement, n: number): { el: HTMLElement; dots: Dot[] } {
  const box = document.createElement('div');
  box.className = 'dots';
  root.append(box);
  const dots = Array.from({ length: n }, (_, index) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'dot';
    el.ariaLabel = `Dot ${index + 1}`;
    box.append(el);
    return { el, index };
  });
  return { el: box, dots };
}
