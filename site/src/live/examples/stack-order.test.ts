// @vitest-environment happy-dom
import { watched } from '@msb235/blits';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDevice } from '../../../../test/gpu-device';
import { setHeld } from '../loop';
import { fakeClock } from '../test-clock';
import flash from './hit-flash';
import board from './light-board';
import stack from './stack-order';

const gpu = vi.hoisted(() => ({ wait: Promise.resolve(null) as Promise<object | null> }));

vi.mock('../gpu-grid', async (load) => ({
  ...(await load<object>()),
  gpuDevice: () => gpu.wait,
  // What a device draws is the browser's; the readout beside it is counted here.
  gpuGrid: () => ({ draw() {}, destroy() {} }),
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
  const before = old.now;
  vi.advanceTimersByTime(32);
  const at = old.now;
  button('colorDodge').click();
  vi.advanceTimersByTime(32);
  expect(old.now).toBe(at);
  const picked = watched()
    .entries()
    .findLast((e) => e.name === 'hit-flash');
  if (!picked) throw new Error('missing picked mode');
  expect(picked.mix).not.toBe(old);
  expect(button('colorDodge').ariaPressed).toBe('true');
  // The replaced mode's mix stays for a seek back, which puts its button and its hits back.
  const hold = picked.hold();
  try {
    hold.seek(before);
    expect(button('difference').ariaPressed).toBe('true');
    expect(button('colorDodge').ariaPressed).toBe('false');
    expect(old.voices('hit').length).toBeGreaterThan(0);
  } finally {
    hold.free();
  }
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

it('settles live light-board spots on blur', async () => {
  const { button } = await start(board);
  vi.advanceTimersByTime(32);
  button('Warm').click();
  vi.advanceTimersByTime(64);
  const warm = entry('light-board')
    ?.mix.voices()
    .find((voice) => voice.state === 'live');
  expect(warm?.state).toBe('live');
  window.dispatchEvent(new Event('blur'));
  vi.advanceTimersByTime(500);
  expect(entry('light-board')?.mix.gain).toBe(0);
  expect(warm?.state).toBe('live');
});

it('does not cut recorded light-board looks on blur while rewound', async () => {
  const { button } = await start(board);
  vi.advanceTimersByTime(32);
  button('Warm').click();
  vi.advanceTimersByTime(64);
  const entryAt = entry('light-board');
  if (!entryAt) throw new Error('missing light board');
  const original = entryAt.mix.now;
  const warm = entryAt.mix.voices().find((voice) => voice.state === 'live');
  expect(warm).toBeDefined();
  vi.advanceTimersByTime(64);
  button('Cool').click();
  vi.advanceTimersByTime(64);
  const after = entryAt.mix.now;
  const cool = entryAt.mix.voices().findLast((voice) => voice.state === 'live');
  expect(cool).toBeDefined();
  const hold = entryAt.hold();
  hold.seek(original);
  hold.free();
  window.dispatchEvent(new Event('blur'));
  expect(entryAt.mix.voices().find((voice) => voice.id === warm?.id)?.state).toBe('live');
  const check = entryAt.hold();
  try {
    check.seek(after);
    expect(entryAt.mix.voices().find((voice) => voice.id === cool?.id)?.state).toBe('live');
  } finally {
    check.free();
  }
});

it.each([
  [stack, 'stack-order-cued'],
  [board, 'light-board'],
] as const)('turns the play button off while a debugger holds the clock', async (demo, name) => {
  const { root, button } = await start(demo);
  vi.advanceTimersByTime(64);
  const play = button('Pause');
  for (const paused of [false, true]) {
    setHeld(root, paused);
    const hold = entry(name)?.hold();
    vi.advanceTimersByTime(32);
    expect(play.disabled).toBe(true);
    play.dispatchEvent(new Event('click'));
    hold?.free();
    vi.advanceTimersByTime(32);
    expect(play.disabled).toBe(false);
    expect(play.textContent).toBe('Pause');
  }
  setHeld(root, false);
  play.click();
  expect(play.textContent).toBe('Play');
});

it('keeps a recorded comparison from a swap or a mode picked while held behind it', async () => {
  const { root, button } = await start(stack);
  vi.advanceTimersByTime(160);
  const before = entry('stack-order-cued')?.mix.now ?? Number.NaN;
  vi.advanceTimersByTime(160);
  button('multiply').click();
  vi.advanceTimersByTime(160);
  const picked = watched()
    .entries()
    .findLast((e) => e.name === 'stack-order-cued');
  if (!picked) throw new Error('missing multiply mix');
  const after = picked.mix.now;
  const count = watched().entries().length;
  const hold = picked.hold();
  try {
    hold.seek(before);
    expect(button('overlay').ariaPressed).toBe('true');
    for (const b of [button('⇄'), button('screen')]) {
      expect(b.disabled).toBe(true);
      b.dispatchEvent(new Event('click'));
    }
    expect(root.textContent).toContain('cued C, A, B');
    hold.seek(after);
    expect(button('multiply').ariaPressed).toBe('true');
    expect(watched().entries()).toHaveLength(count);
    expect(watched().entries()).toContain(picked);
    expect(button('⇄').disabled).toBe(false);
  } finally {
    hold.free();
  }
});

describe('the difference readout beside a GPU', () => {
  const share = (root: HTMLElement) =>
    parseFloat(root.querySelector('.rig-read')?.textContent ?? '');
  const onGpu = async () => {
    gpu.wait = Promise.resolve(fakeDevice().device);
    const { root, button } = await start(stack);
    await vi.waitFor(() => expect(entry('stack-order-cued')).toBeDefined());
    vi.advanceTimersByTime(520);
    return { root, button };
  };

  it('follows the settle on blur, and its return on focus, while paused', async () => {
    const { root, button } = await onGpu();
    button('Pause').click();
    vi.advanceTimersByTime(64);
    const was = share(root);
    expect(was).toBeGreaterThan(0);
    vi.mocked(document.hasFocus).mockReturnValue(false);
    window.dispatchEvent(new Event('blur'));
    vi.advanceTimersByTime(600);
    expect(share(root)).toBe(0);
    vi.mocked(document.hasFocus).mockReturnValue(true);
    window.dispatchEvent(new Event('focus'));
    vi.advanceTimersByTime(600);
    expect(share(root)).toBe(was);
  });

  it('counts each seek of a held clock, however near the last', async () => {
    await onGpu();
    const held = entry('stack-order-cued');
    if (!held) throw new Error('missing stack mix');
    const probes = vi.spyOn(held.mix, 'probe');
    const hold = held.hold();
    try {
      vi.advanceTimersByTime(64);
      const now = held.mix.now;
      const bucket = Math.floor(now / 250) * 250;
      for (const to of [bucket + 10, bucket + 5]) {
        probes.mockClear();
        hold.seek(to);
        expect(probes).toHaveBeenCalled();
      }
      probes.mockClear();
      vi.advanceTimersByTime(320);
      expect(probes).not.toHaveBeenCalled();
    } finally {
      hold.free();
    }
  });
});

it('turns the look buttons off while a debugger holds the board behind a recorded look', async () => {
  const { button } = await start(board);
  vi.advanceTimersByTime(32);
  button('Warm').click();
  vi.advanceTimersByTime(64);
  const held = entry('light-board');
  if (!held) throw new Error('missing light board');
  const warm = held.mix.now;
  vi.advanceTimersByTime(32);
  button('Cool').click();
  vi.advanceTimersByTime(32);
  const cool = held.mix.now;
  const hold = held.hold();
  try {
    hold.seek(warm);
    expect(button('Warm').ariaPressed).toBe('true');
    for (const name of ['Chase', 'Run the show']) {
      expect(button(name).disabled).toBe(true);
      button(name).dispatchEvent(new Event('click'));
    }
    expect(button('Warm').ariaPressed).toBe('true');
    hold.seek(cool);
    expect(button('Cool').ariaPressed).toBe('true');
    expect(button('Chase').disabled).toBe(false);
  } finally {
    hold.free();
  }
});

it.each([
  [['Warm', 'Run the show', 'Cool', 'Chase'], 'Chase', 'false'],
  [['Cool', 'Warm', 'Run the show', 'Run the show'], 'Cool', 'true'],
] as const)(
  'starts from what the choices %j made during initialization come to',
  async (clicks, selected, running) => {
    let ready = () => {};
    gpu.wait = new Promise((resolve) => {
      ready = () => resolve(null);
    });
    const { button } = await start(board);
    for (const name of clicks) button(name).click();
    ready();
    await Promise.resolve();
    const voices = entry('light-board')?.mix.voices() ?? [];
    // One look's three spots and gel, or each look of the show once after the one it leaves at once.
    expect(voices.filter((v) => v.state !== 'done').length).toBeLessThanOrEqual(10);
    vi.advanceTimersByTime(32);
    expect(button(selected).ariaPressed).toBe('true');
    expect(button('Run the show').ariaPressed).toBe(running);
  },
);
