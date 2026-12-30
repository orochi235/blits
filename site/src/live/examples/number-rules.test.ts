// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import type { GpuDevice } from '@msb235/blits/gpu';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fakeDevice } from '../../../../test/gpu-device';
import { fakeClock } from '../test-clock';
import blendModes from './blend-modes';
import hitFlash from './hit-flash';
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

it.each([numberRules, blendModes])(
  'keeps a mode picked before the device is ready',
  async (run) => {
    let finish: (device: null) => void = () => {};
    request.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    stop = run(root);
    const buttons = [...root.querySelectorAll<HTMLButtonElement>('.picker-strip button')];
    expect(buttons.length).toBeGreaterThan(0);
    expect(buttons.every((button) => !button.disabled)).toBe(true);
    expect(root.querySelector<HTMLInputElement>('input[type=range]')?.disabled).toBe(true);
    const last = buttons.at(-1);
    last?.click();
    expect(last?.ariaPressed).toBe('true');
    finish(null);
    await Promise.resolve();
    vi.advanceTimersByTime(32);
    expect(last?.ariaPressed).toBe('true');
    expect(root.querySelector('.picker-name')?.textContent).toContain(last?.textContent ?? '');
  },
);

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

it.each([numberRules, blendModes])(
  'destroys the grids it opened when a later canvas fails',
  async (run) => {
    request.mockResolvedValueOnce(fakeDevice().device);
    const destroy = vi.fn();
    grid.mockReturnValueOnce({ draw: vi.fn(), destroy }).mockImplementationOnce(() => {
      throw new Error('the browser could not provide a WebGPU canvas context.');
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    stop = run(root);
    await Promise.resolve();
    expect(grid).toHaveBeenCalledTimes(2);
    expect(destroy).toHaveBeenCalledOnce();
    expect(root.querySelector('[role=alert]')?.textContent).toContain('WebGPU canvas context');
  },
);

it('retains the hit mode chosen during startup and keeps Auto on reselection', async () => {
  let finish: (device: null) => void = () => {};
  request.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  stop = hitFlash(root);
  const buttons = [...root.querySelectorAll('button')];
  const dodge = buttons.find((b) => b.textContent === 'colorDodge');
  const auto = buttons.find((b) => b.textContent === 'Auto');
  const double = buttons.find((b) => b.textContent === 'Double hit');
  expect(dodge).toBeDefined();
  expect(auto?.disabled).toBe(true);
  expect(double?.disabled).toBe(true);
  dodge?.click();
  expect(dodge?.ariaPressed).toBe('true');
  finish(null);
  await Promise.resolve();
  vi.advanceTimersByTime(32);
  const current = () =>
    watched()
      .entries()
      .find((e) => e.name === 'hit-flash')?.mix;
  const first = current();
  const voice = first?.voices('auto')[0];
  expect(voice).toBeDefined();
  expect(dodge?.ariaPressed).toBe('true');
  dodge?.click();
  vi.advanceTimersByTime(32);
  expect(current()).toBe(first);
  expect(current()?.voices('auto')[0]).toBe(voice);
  auto?.click();
  vi.advanceTimersByTime(400);
  double?.click();
  const hits = first?.voices('hit');
  expect(hits).toHaveLength(2);
  dodge?.click();
  expect(current()?.voices('hit')).toEqual(hits);
});

it('closes the first hit mix when its grid cannot be opened', async () => {
  request.mockResolvedValueOnce(fakeDevice().device);
  grid.mockImplementationOnce(() => {
    throw new Error('grid failed');
  });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  stop = hitFlash(root);
  await Promise.resolve();
  vi.advanceTimersByTime(32);
  expect(grid).toHaveBeenCalledOnce();
  expect(
    watched()
      .entries()
      .some((e) => e.name === 'hit-flash'),
  ).toBe(false);
});

it('frees the blend thumbnails and first pick when the large grid fails', async () => {
  request.mockResolvedValueOnce(fakeDevice().device);
  const destroy = vi.fn();
  grid.mockImplementation(() => {
    if (grid.mock.calls.length > root.querySelectorAll('.picker-strip button').length)
      throw new Error('large preview failed');
    return { draw: vi.fn(), destroy };
  });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  stop = blendModes(root);
  await Promise.resolve();
  vi.advanceTimersByTime(32);
  expect(grid.mock.calls.length).toBeGreaterThan(1);
  expect(destroy).toHaveBeenCalledTimes(grid.mock.calls.length - 1);
  expect(
    watched()
      .entries()
      .some((e) => e.name === 'blend-modes-large'),
  ).toBe(false);
});
