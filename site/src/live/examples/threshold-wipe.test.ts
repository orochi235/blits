// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import wipe from './threshold-wipe';

const device = vi.hoisted(() => ({ request: vi.fn<() => Promise<null>>() }));
vi.mock('../gpu-grid', async (load) => ({
  ...(await load<object>()),
  gpuDevice: device.request,
}));

let restore: () => void;
let fixture: HTMLElement | undefined;
let stop: (() => void) | undefined;
beforeEach(() => {
  restore = fakeClock();
  device.request.mockResolvedValue(null);
  const context = {
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never);
});
afterEach(() => {
  stop?.();
  fixture?.remove();
  fixture = undefined;
  restore();
});

const entry = (mode = 'hardMix') =>
  watched()
    .entries()
    .find((e) => e.name === `threshold-wipe: ${mode}`);
const start = () => {
  const root = document.body.appendChild(document.createElement('div'));
  fixture = root;
  stop = wipe(root);
  const slider = root.querySelector('input') as HTMLInputElement;
  const button = (name: string) =>
    [...root.querySelectorAll('button')].find((b) => b.textContent === name);
  return { root, slider, button };
};
const ready = async () => {
  await Promise.resolve();
};

it('keeps the wipe controls disabled while awaiting the device', async () => {
  let resolve: (v: null) => void = () => {};
  device.request.mockReturnValueOnce(
    new Promise((done) => {
      resolve = done;
    }),
  );
  const { slider, button } = start();
  expect(slider.disabled).toBe(true);
  expect(button('Play')?.disabled).toBe(true);
  resolve(null);
  await ready();
  expect(slider.disabled).toBe(false);
  expect(button('Pause')?.disabled).toBe(false);
});

it('shows an unavailable fallback canvas without registering a mix', async () => {
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
  const { root } = start();
  await ready();
  expect(root.querySelector('.live-failed[role="alert"]')?.textContent).toContain('canvas context');
  expect(root.hasAttribute('data-failed')).toBe(true);
  expect(entry()).toBeUndefined();
  stop?.();
  expect(root.childElementCount).toBe(0);
  expect(root.hasAttribute('data-failed')).toBe(false);
});

it('starts at the beginning of the sweep when the page is already running', async () => {
  vi.advanceTimersByTime(3100);
  const { slider } = start();
  await ready();
  vi.advanceTimersByTime(32);
  expect(Number(slider.value)).toBeLessThan(40);
});

it('drops the old mode and restores its sweep when the debugger seeks back', async () => {
  const { button } = start();
  await ready();
  vi.advanceTimersByTime(32);
  const old = entry()?.mix;
  if (!old) throw new Error('missing first mode');
  const before = old.now;
  vi.advanceTimersByTime(32);
  const dropped = old.now;
  button('linearLight')?.click();
  vi.advanceTimersByTime(32);
  expect(old.now).toBe(dropped);
  expect(entry()?.mix).toBe(old);
  const current = entry('linearLight');
  if (!current) throw new Error('missing picked mode');
  const hold = current.hold();
  try {
    hold.seek(before);
    expect(button('hardMix')?.ariaPressed).toBe('true');
    expect(old.voices()).toHaveLength(1);
    expect(old.now).toBe(before);
  } finally {
    hold.free();
  }
});

it('draws immediately when the paused sweep position or map changes', async () => {
  const { root, slider, button } = start();
  await ready();
  vi.advanceTimersByTime(32);
  const put = vi.mocked(root.querySelector('canvas')?.getContext('2d')?.putImageData);
  if (!put) throw new Error('missing canvas drawing context');
  setHeld(root, true);
  let draws = put.mock.calls.length;
  slider.value = '700';
  slider.dispatchEvent(new Event('input'));
  expect(put.mock.calls.length).toBeGreaterThan(draws);
  draws = put.mock.calls.length;
  button('clouds')?.click();
  expect(put.mock.calls.length).toBeGreaterThan(draws);
});

it('puts the map back with the mode on a seek back', async () => {
  const { button } = start();
  await ready();
  vi.advanceTimersByTime(64);
  const before = entry()?.mix.now ?? Number.NaN;
  vi.advanceTimersByTime(32);
  button('clouds')?.click();
  vi.advanceTimersByTime(32);
  expect(button('clouds')?.ariaPressed).toBe('true');
  const current = watched().entries().at(-1);
  if (!current) throw new Error('missing picked map');
  const after = current.mix.now;
  const hold = current.hold();
  try {
    hold.seek(before);
    expect(button('iris')?.ariaPressed).toBe('true');
    expect(button('clouds')?.ariaPressed).toBe('false');
    hold.seek(after);
    expect(button('clouds')?.ariaPressed).toBe('true');
  } finally {
    hold.free();
  }
});
