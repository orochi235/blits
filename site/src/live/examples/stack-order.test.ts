// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fakeClock } from '../test-clock';
import flash from './hit-flash';
import board from './light-board';
import stack from './stack-order';

const gpu = vi.hoisted(() => ({ wait: Promise.resolve(null) }));

vi.mock('../gpu-grid', async (load) => ({
  ...(await load<object>()),
  gpuDevice: () => gpu.wait,
}));

const image = (width: number, height: number) => ({
  width,
  height,
  data: new Uint8ClampedArray(4 * width * height),
});
let restore: () => void;
let fixture: HTMLElement | undefined;
let stop: (() => void) | undefined;

beforeEach(() => {
  restore = fakeClock();
  gpu.wait = Promise.resolve(null);
  vi.stubGlobal(
    'ImageData',
    class {
      readonly width: number;
      readonly height: number;
      readonly data: Uint8ClampedArray;
      constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
        this.data = image(width, height).data;
      }
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    createImageData: image,
    putImageData: vi.fn(),
  } as never);
});
afterEach(() => {
  stop?.();
  fixture?.remove();
  fixture = undefined;
  restore();
  vi.unstubAllGlobals();
});

const entry = (name: string) =>
  watched()
    .entries()
    .find((e) => e.name === name);
async function start(demo: typeof stack) {
  const root = document.body.appendChild(document.createElement('div'));
  fixture = root;
  stop = demo(root);
  await Promise.resolve();
  return {
    root,
    button(name: string) {
      const button = [...root.querySelectorAll('button')].find((b) => b.textContent === name);
      if (!button) throw new Error(`missing ${name} button`);
      return button;
    },
  };
}

it('accepts Double hit before the first frame and starts Auto at setup time', async () => {
  vi.advanceTimersByTime(3100);
  const { button } = await start(flash);
  const clock = entry('hit-flash')?.mix;
  if (!clock) throw new Error('missing hit flashes');
  button('Double hit').click();
  expect(clock.voices('hit')).toHaveLength(2);
  vi.advanceTimersByTime(32);
  expect(clock.voices('auto')[0]?.elapsed).toBeLessThan(100);
});

it('makes room for the latest Double hit bursts and stops syncing the replaced mix', async () => {
  const { button } = await start(flash);
  vi.advanceTimersByTime(32);
  const old = entry('hit-flash')?.mix;
  if (!old) throw new Error('missing original hit flashes');
  button('Auto').click();
  for (let i = 0; i < 5; i++) button('Double hit').click();
  const hits = old.voices('hit');
  expect(hits).toHaveLength(7);
  expect(hits.at(-1)?.id).toBeGreaterThan(hits[0]?.id ?? 0);
  const at = old.now;
  button('colorDodge').click();
  vi.advanceTimersByTime(32);
  expect(old.now).toBe(at);
  expect(entry('hit-flash')?.mix).not.toBe(old);
});

it('keeps neighboring swap buttons focused and drops both original mixes', async () => {
  const { button } = await start(stack);
  vi.advanceTimersByTime(32);
  const old = [entry('stack-order-cued')?.mix, entry('stack-order-yours')?.mix];
  const times = old.map((mix) => mix?.now);
  expect(old.every((mix) => mix !== undefined)).toBe(true);
  const swap = button('⇄');
  expect(swap.ariaLabel).toBe('Swap C and A');
  swap.focus();
  swap.click();
  expect(document.activeElement).toBe(swap);
  expect(swap.ariaLabel).toBe('Swap A and C');
  swap.click();
  expect(swap.ariaLabel).toBe('Swap C and A');
  vi.advanceTimersByTime(32);
  expect(old.map((mix) => mix?.now)).toEqual(times);
});

it('restores the earlier stack captions and mode while the panel holds the clock', async () => {
  const { root, button } = await start(stack);
  vi.advanceTimersByTime(160);
  const before = entry('stack-order-cued')?.mix.now;
  if (before === undefined) throw new Error('missing stack mix');
  vi.advanceTimersByTime(160);
  button('⇄').click();
  button('multiply').click();
  vi.advanceTimersByTime(160);
  const current = watched()
    .entries()
    .filter((e) => e.name === 'stack-order-cued')
    .at(-1);
  if (!current) throw new Error('missing replacement mix');
  const after = current.mix.now;
  expect(root.textContent).toContain('cued A, C, B');
  const hold = current.hold();
  try {
    hold.seek(before);
    expect(root.textContent).toContain('cued C, A, B');
    expect(button('overlay').ariaPressed).toBe('true');
    hold.seek(after);
    expect(root.textContent).toContain('cued A, C, B');
    expect(button('multiply').ariaPressed).toBe('true');
  } finally {
    hold.free();
  }
});

it.each([stack, board])(
  'applies playback and look choices made during device initialization',
  async (demo) => {
    let ready: (() => void) | undefined;
    gpu.wait = new Promise((resolve) => {
      ready = () => resolve(null);
    });
    const { button } = await start(demo);
    button('Pause').click();
    if (demo === board) button('Blackout').click();
    expect(button('Play')).toBeTruthy();
    ready?.();
    await Promise.resolve();
    vi.advanceTimersByTime(320);
    expect(button('Play')).toBeTruthy();
    if (demo === board) expect(button('Blackout').ariaPressed).toBe('true');
  },
);

it('settles lights on blur at the tape tip without cutting a recorded look when rewound', async () => {
  const { button } = await start(board);
  vi.advanceTimersByTime(32);
  button('Warm').click();
  vi.advanceTimersByTime(1000);
  const entryAt = entry('light-board');
  if (!entryAt) throw new Error('missing light board');
  const warm = entryAt.mix.voices()[0];
  const original = entryAt.mix.now;
  window.dispatchEvent(new Event('blur'));
  expect(warm?.state).toBe('fading');
  window.dispatchEvent(new Event('focus'));
  vi.advanceTimersByTime(1000);
  button('Cool').click();
  vi.advanceTimersByTime(1000);
  const after = entryAt.mix.now;
  const hold = entryAt.hold();
  hold.seek(original);
  hold.free();
  window.dispatchEvent(new Event('blur'));
  expect(entryAt.mix.voices()[0]?.state).toBe('live');
  const check = entryAt.hold();
  try {
    check.seek(after);
    expect(entryAt.mix.voices().some((voice) => voice.state === 'live')).toBe(true);
    expect(entryAt.mix.voices().every((voice) => voice.id !== warm?.id)).toBe(true);
  } finally {
    check.free();
  }
});
