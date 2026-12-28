// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { demo } from './demo';
import { setHeld } from './loop';
import { field } from './start/field';
import canvas from './start-canvas';
import dom from './start-dom';
import { fakeClock } from './test-clock';

let undo: () => void;
let root: HTMLElement;
beforeEach(() => {
  undo = fakeClock();
  root = document.body.appendChild(document.createElement('div'));
});
afterEach(() => {
  root.remove();
  undo();
});

const fieldAt = (root: HTMLElement) => {
  let stage: ReturnType<typeof field> | undefined;
  const stop = demo((d) => {
    stage = field(d);
  })(root);
  if (!stage) throw new Error('missing field');
  return { ...stage, stop };
};

it('keeps both starter stages restartable and leaves the host’s own content alone', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    {} as CanvasRenderingContext2D,
  );
  const label = root.appendChild(document.createElement('p'));
  for (const [run, selector] of [
    [canvas, 'canvas'],
    [dom, '.dots'],
  ] as const) {
    for (let i = 0; i < 2; i++) {
      const stop = run(root);
      expect(root.querySelectorAll(selector)).toHaveLength(1);
      stop();
      expect([...root.children]).toEqual([label]);
    }
  }
});

it('explains when the canvas is unavailable and removes its error when stopped', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const stop = canvas(root);
  expect(root.querySelector('canvas')).toBeNull();
  expect(root.textContent).toContain('Unable to create a 2D canvas context.');
  stop();
  expect(root.childNodes).toHaveLength(0);
});

it('removes pointer callbacks from its retained canvas and draws outer dots inside the edge', () => {
  const arc = vi.fn<(x: number, y: number, radius: number) => void>();
  const ctx = { arc, setTransform: vi.fn(), clearRect: vi.fn(), beginPath: vi.fn(), fill: vi.fn() };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D,
  );
  const stage = fieldAt(root);
  const el = root.querySelector('canvas');
  if (el === null) throw new Error('expected a canvas stage');
  Object.defineProperty(el, 'clientWidth', { value: 320 });
  const moved = vi.fn();
  stage.onPointer(moved);
  el.dispatchEvent(new PointerEvent('pointerleave'));
  expect(moved).toHaveBeenCalledTimes(1);
  stage.clear();
  for (const dot of stage.dots) stage.dot(dot, 5, 8, 1);
  for (const [x, y, radius] of arc.mock.calls) {
    expect(x - radius).toBeGreaterThanOrEqual(0);
    expect(x + radius).toBeLessThanOrEqual(320);
    expect(y - radius).toBeGreaterThanOrEqual(0);
  }
  stage.stop();
  el.dispatchEvent(new PointerEvent('pointerleave'));
  expect(moved).toHaveBeenCalledTimes(1);
});

it('updates the halo position when the canvas moves under a stationary pointer', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    {} as CanvasRenderingContext2D,
  );
  const stage = fieldAt(root);
  try {
    const canvas = root.querySelector('canvas');
    if (!canvas) throw new Error('missing canvas');
    let top = 100;
    vi.spyOn(canvas, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(10, top, 320, 260),
    );
    canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: 100, clientY: 200 }));
    const original = stage.pointer.y;
    top -= 30;
    window.dispatchEvent(new Event('scroll'));
    expect(stage.pointer.y).toBeGreaterThan(original);
    top = 100;
    window.dispatchEvent(new Event('resize'));
    expect(stage.pointer.y).toBe(original);
  } finally {
    stage.stop();
  }
});

it('redraws the swell when the pointer moves on a paused canvas', () => {
  const arc = vi.fn<(x: number, y: number, radius: number) => void>();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    arc,
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    fill: vi.fn(),
  } as never);
  const stop = canvas(root);
  try {
    const el = root.querySelector('canvas');
    if (!el) throw new Error('missing canvas');
    Object.defineProperty(el, 'clientWidth', { value: 320 });
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 320, 260));
    vi.advanceTimersByTime(16);
    setHeld(root, true);
    const before = Math.max(...arc.mock.calls.map(([, , radius]) => radius));
    arc.mockClear();
    el.dispatchEvent(new PointerEvent('pointermove', { clientX: 160, clientY: 130 }));
    expect(Math.max(...arc.mock.calls.map(([, , radius]) => radius))).toBeGreaterThan(before);
  } finally {
    stop();
  }
});
