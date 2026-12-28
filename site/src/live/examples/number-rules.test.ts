// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import type { GpuDevice } from '@msb235/blits/gpu';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fakeDevice } from '../../../../test/gpu-device';
import { fakeClock } from '../test-clock';
import blendModes from './blend-modes';
import numberRules from './number-rules';
import whiteBalance from './white-balance';

const { request, grid } = vi.hoisted(() => ({
  request: vi.fn<() => Promise<GpuDevice | null>>(),
  grid: vi.fn<() => { draw(): void; destroy(): void }>(),
}));
vi.mock('../gpu-grid', async (load) => ({
  ...(await load<object>()),
  gpuDevice: request,
  gpuGrid: grid,
}));

let restore: () => void;
let root: HTMLElement;
let stop: (() => void) | undefined;
beforeEach(() => {
  restore = fakeClock();
  request.mockReset().mockResolvedValue(null);
  grid.mockReset();
  root = document.body.appendChild(document.createElement('div'));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: vi.fn(),
  } as never);
});
afterEach(() => {
  stop?.();
  stop = undefined;
  root.remove();
  restore();
});

it.each([
  ['number-rules', numberRules],
  ['blend-modes', blendModes],
  ['white-balance', whiteBalance],
] as const)('starts %s at the beginning after a delayed mount', async (name, run) => {
  vi.advanceTimersByTime(5000);
  stop = run(root);
  await Promise.resolve();
  vi.advanceTimersByTime(32);
  const entry = watched()
    .entries()
    .find((e) => e.name === name);
  expect(entry).toBeDefined();
  expect(entry?.mix.voices()[0]?.elapsed).toBeLessThan(40);
});

it('enables rule choices only once they can be made', async () => {
  let finish: (device: null) => void = () => {};
  request.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  stop = numberRules(root);
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('.picker-strip button')];
  expect(buttons.length).toBeGreaterThan(0);
  expect(buttons.every((button) => button.disabled)).toBe(true);
  finish(null);
  await Promise.resolve();
  expect(buttons.every((button) => !button.disabled)).toBe(true);
  const last = buttons.at(-1);
  last?.click();
  vi.advanceTimersByTime(16);
  expect(last?.ariaPressed).toBe('true');
});

it('keeps recorded rule picks when the panel is behind a selection', async () => {
  stop = numberRules(root);
  await Promise.resolve();
  vi.advanceTimersByTime(32);
  const entry = watched()
    .entries()
    .find((e) => e.name === 'number-rules');
  if (!entry) throw new Error('missing number rules mix');
  const before = entry.mix.now;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('.picker-strip button')];
  vi.advanceTimersByTime(32);
  buttons[0]?.click();
  vi.advanceTimersByTime(32);
  const hold = entry.hold();
  try {
    hold.seek(before);
    expect(buttons.every((button) => button.disabled)).toBe(true);
    const entries = watched().entries().length;
    buttons.at(-1)?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(watched().entries()).toHaveLength(entries);
    expect(buttons.at(-1)?.ariaPressed).toBe('false');
  } finally {
    hold.free();
  }
  vi.advanceTimersByTime(32);
  buttons.at(-1)?.click();
  expect(buttons.at(-1)?.ariaPressed).toBe('true');
});

it('rejects weight edits behind the panel position and accepts them after release', async () => {
  stop = whiteBalance(root);
  await Promise.resolve();
  vi.advanceTimersByTime(32);
  const entry = watched()
    .entries()
    .find((e) => e.name === 'white-balance');
  if (!entry) throw new Error('missing white balance mix');
  const inputs = [...root.querySelectorAll<HTMLInputElement>('input[type=range]')];
  const before = entry.mix.now;
  vi.advanceTimersByTime(32);
  const edit = (input: HTMLInputElement) => {
    input.value = '0.5';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  for (const input of inputs) edit(input);
  vi.advanceTimersByTime(32);
  const hold = entry.hold();
  try {
    hold.seek(before);
    expect(inputs).toHaveLength(2);
    expect(inputs.every((input) => input.disabled)).toBe(true);
    const weights = entry.mix.voices().map((voice) => voice.weight);
    for (const input of inputs) edit(input);
    expect(entry.mix.voices().map((voice) => voice.weight)).toEqual(weights);
  } finally {
    hold.free();
  }
  vi.advanceTimersByTime(32);
  expect(inputs.every((input) => !input.disabled)).toBe(true);
  for (const input of inputs) edit(input);
  expect(entry.mix.voices().map((voice) => voice.weight)).toEqual([0.5, 0.5]);
});

it('destroys the grids it opened when a later canvas fails', async () => {
  request.mockResolvedValueOnce(fakeDevice().device);
  const destroy = vi.fn();
  grid.mockReturnValueOnce({ draw: vi.fn(), destroy }).mockImplementationOnce(() => {
    throw new Error('the browser could not provide a WebGPU canvas context.');
  });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  stop = numberRules(root);
  await Promise.resolve();
  expect(grid).toHaveBeenCalledTimes(2);
  expect(destroy).toHaveBeenCalledOnce();
  expect(root.querySelector('[role=alert]')?.textContent).toContain('WebGPU canvas context');
});
