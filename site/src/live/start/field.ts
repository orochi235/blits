/** One dot on the canvas, in 0..1 across and down. */
export interface Dot {
  x: number;
  y: number;
  /** Distance from the middle, 0..1. */
  r: number;
}

export const COLS = 40;
export const ROWS = 12;
const HEIGHT = 260;
const RADIUS = 8;
const EDGE_Y = RADIUS + 5;
const edgeX = (width: number) => Math.min(RADIUS, width / 2);

/** A canvas in `root` with a `COLS` × `ROWS` grid of dots, and where the pointer is over it. */
export function field(root: HTMLElement) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('Unable to create a 2D canvas context.');
  root.append(canvas);

  const dots: Dot[] = [];
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      const x = (i + 0.5) / COLS;
      const y = (j + 0.5) / ROWS;
      dots.push({ x, y, r: Math.hypot(x - 0.5, (y - 0.5) * 0.4) / 0.55 });
    }

  // Off the canvas, the pointer is at (-1, -1), far from every dot.
  const pointer = { x: -1, y: -1 };
  const moved: (() => void)[] = [];
  const at = (x: number, y: number, notify = false) => {
    if (!notify && pointer.x === x && pointer.y === y) return;
    pointer.x = x;
    pointer.y = y;
    for (const f of moved) f();
  };
  let client: { x: number; y: number } | undefined;
  const place = () => {
    const box = canvas.getBoundingClientRect();
    if (
      !client ||
      box.width <= 2 * RADIUS ||
      box.height === 0 ||
      client.x < box.left ||
      client.x > box.right ||
      client.y < box.top ||
      client.y > box.bottom
    ) {
      at(-1, -1);
      return;
    }
    at(
      (client.x - box.left - RADIUS) / (box.width - 2 * RADIUS),
      ((client.y - box.top) * (HEIGHT / box.height) - EDGE_Y) / (HEIGHT - 2 * EDGE_Y),
    );
  };
  const move = (e: PointerEvent) => {
    client = { x: e.clientX, y: e.clientY };
    place();
  };
  const leave = () => {
    client = undefined;
    at(-1, -1, true);
  };
  canvas.addEventListener('pointerenter', move);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerleave', leave);
  window.addEventListener('scroll', place, { capture: true, passive: true });

  let width = 0;
  return {
    dots,
    pointer,
    stop() {
      canvas.removeEventListener('pointerenter', move);
      canvas.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', place, true);
      canvas.removeEventListener('pointerleave', leave);
      moved.length = 0;
      canvas.remove();
    },
    /** Calls `f` whenever the pointer moves. */
    onPointer: (f: () => void) => moved.push(f),
    /** Clears the canvas for a new frame. */
    clear() {
      width = canvas.clientWidth;
      const dpr = devicePixelRatio;
      // Setting a canvas's size resets its bitmap, so it is set only when it changes.
      const w = Math.floor(width * dpr);
      const h = Math.floor(HEIGHT * dpr);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, HEIGHT);
      ctx.fillStyle = getComputedStyle(root).color;
    },
    /** Draws one dot, raised by `lift` and as faint as `alpha`, with radius `size`. */
    dot(dot: Dot, lift: number, size: number, alpha: number) {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      const x = edgeX(width);
      ctx.arc(
        x + dot.x * (width - 2 * x),
        EDGE_Y + dot.y * (HEIGHT - 2 * EDGE_Y) - lift,
        Math.min(size, x),
        0,
        2 * Math.PI,
      );
      ctx.fill();
    },
  };
}
