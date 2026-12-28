// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fakeClock } from '../test-clock';
import blendModes from './blend-modes';
import numberRules from './number-rules';
import whiteBalance from './white-balance';

const request = vi.hoisted(() => vi.fn<() => Promise<null>>());
vi.mock('../gpu-grid', async (load) => ({
  ...(await load<object>()),
  gpuDevice: request,
}));

let restore: () => void;
let root: HTMLElement;
let stop: (() => void) | undefined;
beforeEach(() => {
  restore = fakeClock();
  request.mockResolvedValue(null);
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
  const entry = watched().entries().find((e) => e.name === name);
  expect(entry).toBeDefined();
  expect(entry?.mix.voices()[0]?.elapsed).toBeLessThan(40);
});
