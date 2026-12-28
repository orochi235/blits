// @vitest-environment happy-dom
import { kit, patch, sum, type Transport, transport } from '@msb235/blits';
import { createHistory } from '@weasel-js/history';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEAVE, logoAt, SHADE, shareLogoClock } from '../explainers/hues';
import { Player } from '../explainers/kit/player';
import { FRAME } from '../explainers/kit/scene';
import { SETTLE } from '../explainers/kit/settle-ms';
import { fakeClock } from './test-clock';

// The sign itself is blinken's; a stand-in records what the logo asks of it.
const rig = vi.hoisted(() => ({
  signs: [] as {
    layers: [string, boolean | number][];
    restarts: number;
    draws: number;
    canvas: HTMLCanvasElement;
    destroyed: boolean;
    clock?: Transport;
    sought?: number;
    heldAt?: number;
    mix?: { gain: number };
    voices: {
      owner: unknown;
      state: string;
      fade: unknown;
      rise: unknown;
      elapsed: number;
      seek: unknown;
    }[];
  }[],
  near: [] as number[],
  /** The standing scene's still stretch, from its start by default. */
  active: { start: 0, ms: 14_000 },
  /** What the halo weighs, where it lags what it was asked for. */
  halo: undefined as number | undefined,
  /** Whether each voice plays with its sign's clock; else its test says how far it is. */
  playing: false,
  /** The pointer the halo is lit round. */
  around: undefined as object | undefined,
  /** Thrown by the next sign made. */
  refuse: undefined as Error | undefined,
}));

vi.mock('@msb235/blinken', async (load) => {
  const { vi } = await import('vitest');
  return {
    ...(await load<object>()),
    createMarquee(
      canvas: HTMLCanvasElement,
      opts: { ticker: { add(fn: () => void): void }; transport?: Transport },
    ) {
      const refused = rig.refuse;
      rig.refuse = undefined;
      if (refused !== undefined) throw refused;
      const sign = {
        layers: [],
        restarts: 0,
        draws: 0,
        canvas,
        destroyed: false,
        voices: [],
        clock: opts.transport,
      } as (typeof rig.signs)[number];
      rig.signs.push(sign);
      opts.ticker.add(() => sign.draws++);
      const voice = (spec: { owner?: unknown; seek?: number }) => {
        if (spec.seek !== undefined) sign.sought = spec.seek;
        let elapsed = 0;
        const h = {
          owner: spec.owner,
          state: 'live',
          fade: vi.fn(),
          rise: vi.fn(),
          weight: 1,
          get elapsed() {
            return rig.playing ? (opts.transport?.now ?? 0) : elapsed;
          },
          set elapsed(ms: number) {
            elapsed = ms;
          },
          seek: vi.fn(),
        };
        sign.voices.push(h);
        return h;
      };
      const mix = {
        get now() {
          return opts.transport?.now ?? 0;
        },
        gain: 1,
        rebase() {},
        cue: voice,
        owns: () => ({ weightOf: () => rig.halo ?? rig.near.at(-1) ?? 0 }),
        plot() {},
        around: (at: object) => {
          rig.around = at;
          return () => 1;
        },
        voices: () => sign.voices,
      };
      sign.mix = mix;
      return {
        mix,
        board: { cols: 2, rows: 1, margin: 0, dots: [{ kind: 'dot', x: 0, y: 0 }] },
        setLayer: (name: string, on: boolean | number) => sign.layers.push([name, on]),
        setProgram() {},
        restart: () => sign.restarts++,
        seek: (to: number, options?: { hold?: boolean }) => {
          if (options?.hold) sign.heldAt = to;
        },
        pass: () => ({
          at: 0,
          scenes: [
            {
              scene: 0,
              start: 0,
              ms: 14_000,
              parts: { enter: { start: 0, ms: 0 }, active: rig.active, exit: rig.active },
            },
          ],
        }),
        destroy: () => {
          sign.destroyed = true;
        },
      };
    },
  };
});

vi.mock('@msb235/blits', async (load) => {
  const real = await load<typeof import('@msb235/blits')>();
  return {
    ...real,
    level: (...args: Parameters<typeof real.level>) => {
      const l = real.level(...args);
      const set = l.set;
      l.set = (v: number) => {
        rig.near.push(v);
        set(v);
      };
      return l;
    },
  };
});

const { playLogo } = await import('./logo');

/** `matchMedia` with each query's answer and a way to change it. */
const media = new Map<string, { matches: boolean; fns: Set<() => void> }>();
const setMedia = (query: string, matches: boolean) => {
  const q = media.get(query);
  if (q === undefined) return;
  q.matches = matches;
  for (const fn of q.fns) fn();
};

let undo = () => {};
let stop = () => {};
let link: HTMLAnchorElement;
beforeEach(() => {
  undo = fakeClock();
  rig.signs = [];
  rig.near = [];
  rig.active = { start: 0, ms: 14_000 };
  rig.halo = undefined;
  rig.playing = false;
  rig.refuse = undefined;
  media.clear();
  vi.stubGlobal('matchMedia', (query: string) => {
    const q = { matches: false, fns: new Set<() => void>() };
    media.set(query, q);
    return {
      get matches() {
        return q.matches;
      },
      addEventListener: (_: string, fn: () => void) => q.fns.add(fn),
      removeEventListener: (_: string, fn: () => void) => q.fns.delete(fn),
    };
  });
  link = document.body.appendChild(document.createElement('a'));
  link.href = '/';
});
afterEach(() => {
  stop();
  vi.unstubAllGlobals();
  link.remove();
  undo();
});

const last = () => rig.signs.at(-1) as (typeof rig.signs)[number];
const rainbow = () =>
  last()
    .layers.filter(([n]) => n === 'rainbow')
    .at(-1)?.[1];
const start = () => {
  const canvas = link.appendChild(document.createElement('canvas'));
  stop = playLogo(canvas);
};

describe('the logo', () => {
  it('keeps its rainbow while its link has focus and the pointer leaves', () => {
    start();
    link.focus();
    link.dispatchEvent(new Event('pointerenter'));
    link.dispatchEvent(new Event('pointerleave'));
    expect(rainbow()).toBe(true);
  });

  it('runs its rainbow on focus without lighting a halo', () => {
    start();
    link.focus();
    expect(rainbow()).toBe(true);
    expect(rig.near.at(-1) ?? 0).toBe(0);
  });

  it('keeps its rainbow through a change of theme while its link has focus', () => {
    start();
    link.focus();
    setMedia('(prefers-color-scheme: dark)', true);
    expect(rig.signs).toHaveLength(2);
    expect(rainbow()).toBe(true);
  });

  it('stands at once when asked for less motion', () => {
    start();
    setMedia('(prefers-reduced-motion: reduce)', true);
    expect(last().restarts).toBe(1);
    expect(last().heldAt).toBe(0);
  });

  it('settles to rest when it loads out of focus, then draws nothing until focus', () => {
    vi.mocked(document.hasFocus).mockReturnValue(false);
    start();
    vi.advanceTimersByTime(SETTLE / 2);
    expect(last().draws).toBeGreaterThan(0);
    expect(last().mix?.gain).toBeLessThan(1);
    expect(last().mix?.gain).toBeGreaterThan(0);
    vi.advanceTimersByTime(SETTLE);
    expect(last().mix?.gain).toBe(0);
    const { draws } = last();
    vi.advanceTimersByTime(1000);
    expect(last().draws).toBe(draws);
    vi.mocked(document.hasFocus).mockReturnValue(true);
    window.dispatchEvent(new Event('focus'));
    vi.advanceTimersByTime(1000);
    expect(last().mix?.gain).toBe(1);
    expect(last().draws).toBeGreaterThan(draws);
  });

  it('settles to rest on blur and rises on focus', () => {
    start();
    vi.advanceTimersByTime(100);
    vi.mocked(document.hasFocus).mockReturnValue(false);
    window.dispatchEvent(new Event('blur'));
    vi.advanceTimersByTime(SETTLE / 2);
    const gain = last().mix?.gain ?? 1;
    expect(gain).toBeLessThan(1);
    expect(gain).toBeGreaterThan(0);
    vi.advanceTimersByTime(1000);
    expect(last().mix?.gain).toBe(0);
    vi.mocked(document.hasFocus).mockReturnValue(true);
    window.dispatchEvent(new Event('focus'));
    vi.advanceTimersByTime(1000);
    expect(last().mix?.gain).toBe(1);
    expect(last().voices[0]?.fade).not.toHaveBeenCalled();
  });
});

it('wakes and disables the rainbow when reduced motion changes after idling', () => {
  start();
  link.focus();
  vi.advanceTimersByTime(31_000);
  const idle = last().draws;
  vi.advanceTimersByTime(100);
  expect(last().draws).toBe(idle);
  setMedia('(prefers-reduced-motion: reduce)', true);
  expect(rainbow()).toBe(false);
  vi.advanceTimersByTime(100);
  expect(last().draws).toBeGreaterThan(idle);
});

it('stops supplying a hue phase after teardown', () => {
  start();
  const voice = last().voices[0];
  if (voice === undefined) throw new Error('expected a hue voice');
  voice.elapsed = 123;
  expect(logoAt()).toBe(123);
  stop();
  expect(logoAt()).toBe(0);
});

it('continues its focus fade when the first blur frame comes after the idle cutoff', () => {
  start();
  vi.advanceTimersByTime(100);
  const draws = last().draws;
  vi.spyOn(performance, 'now').mockReturnValue(31_000);
  vi.mocked(document.hasFocus).mockReturnValue(false);
  window.dispatchEvent(new Event('blur'));
  vi.advanceTimersByTime(90);
  expect(last().draws).toBeGreaterThan(draws);
});

it('wakes its idle canvas after the backing size changes', () => {
  let resized: MutationCallback | undefined;
  vi.stubGlobal(
    'MutationObserver',
    class {
      constructor(callback: MutationCallback) {
        resized = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  start();
  vi.advanceTimersByTime(31_000);
  const draws = last().draws;
  vi.advanceTimersByTime(100);
  expect(last().draws).toBe(draws);
  if (resized === undefined) throw new Error('expected a canvas resize observer');
  resized([], {} as MutationObserver);
  vi.advanceTimersByTime(100);
  expect(last().draws).toBeGreaterThan(draws);
});

it('steps through a 70 Hz display without exceeding 30 frames a second', () => {
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => frames.push(fn));
  start();
  for (let i = 0; i < 70; i++) frames.shift()?.((1000 * i) / 70);
  expect(last().draws).toBeGreaterThan(0);
  expect(last().draws).toBeLessThanOrEqual(30);
});

it('paints the first frame even if it arrives after the idle cutoff', () => {
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => frames.push(fn));
  start();
  vi.spyOn(performance, 'now').mockReturnValue(31_000);
  link.focus();
  frames.shift()?.(31_000);
  expect(last().draws).toBe(1);
  for (let t = 31_050; t <= 32_000; t += 50) frames.shift()?.(t);
  const idle = last().draws;
  frames.shift()?.(32_050);
  expect(last().draws).toBe(idle);
});

it('joins Home’s transport and aligns the hue once without seeking on each frame', () => {
  const clock = transport();
  clock.sync(0);
  const { close: disconnect } = shareLogoClock(clock, () => 125);
  try {
    start();
    expect(last().clock).toBe(clock);
    expect(last().sought).toBe(125);
    const hue = last().voices[0];
    clock.sync(80);
    vi.advanceTimersByTime(80);
    expect(last().draws).toBeGreaterThan(0);
    expect(clock.now).toBe(80);
    expect(hue?.seek).not.toHaveBeenCalled();
  } finally {
    disconnect();
  }
  // Off Home it plays on a transport of its own.
  expect(last().clock).toBeDefined();
  expect(last().clock).not.toBe(clock);
});

/** The number of draws over `ms` more: 21 a second at most, on frames 16 ms apart. */
const drawsIn = (ms: number) => {
  const before = last().draws;
  vi.advanceTimersByTime(ms);
  return last().draws - before;
};
const point = (type: string, at?: { clientX: number; clientY: number }) =>
  link.dispatchEvent(at === undefined ? new Event(type) : new PointerEvent(type, at));
const blur = () => {
  vi.mocked(document.hasFocus).mockReturnValue(false);
  window.dispatchEvent(new Event('blur'));
};
/** Gives each canvas a size, two dots by one with no margin, so a pointer has a place on it. */
const sized = () =>
  vi
    .spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect')
    .mockReturnValue({ left: 0, top: 0, width: 2, height: 1 } as DOMRect);

describe('a standing logo', () => {
  it('draws nothing between two hue sweeps, and each sweep whole', () => {
    rig.playing = true;
    start();
    vi.advanceTimersByTime(1000);
    expect(drawsIn(1700)).toBe(0);
    expect(drawsIn(1300)).toBeGreaterThan(22);
    vi.advanceTimersByTime(600);
    expect(drawsIn(2000)).toBe(0);
  });

  it.each([0, 8])('finds the end of its nap in mix time at rate %s', (rate) => {
    rig.playing = true;
    start();
    vi.advanceTimersByTime(1000);
    const clock = last().clock as Transport;
    clock.rate = rate;
    vi.advanceTimersByTime(700);
    if (rate === 0) expect(drawsIn(5000)).toBe(0);
    // At 8 it takes 340 ms from one sweep to the next, less than the lights take to fall.
    else expect(drawsIn(1000)).toBeGreaterThan(18);
  });

  it('settles on a blur during a nap', () => {
    start();
    vi.advanceTimersByTime(1000);
    expect(drawsIn(200)).toBe(0);
    blur();
    expect(drawsIn(SETTLE / 2)).toBeGreaterThan(3);
    expect(last().mix?.gain).toBeLessThan(1);
    vi.advanceTimersByTime(SETTLE);
    expect(last().mix?.gain).toBe(0);
    expect(drawsIn(1000)).toBe(0);
  });

  it('settles on a blur while it is idle', () => {
    start();
    link.focus();
    vi.advanceTimersByTime(32_000);
    expect(drawsIn(200)).toBe(0);
    blur();
    vi.advanceTimersByTime(SETTLE + 100);
    expect(last().mix?.gain).toBe(0);
  });

  it('draws the halo’s fall after a long still hover', () => {
    sized();
    start();
    point('pointerenter', { clientX: 1, clientY: 0.5 });
    vi.advanceTimersByTime(5000);
    rig.halo = 0.5;
    point('pointerleave');
    expect(drawsIn(2000)).toBeGreaterThan(35);
    rig.halo = 0;
    vi.advanceTimersByTime(700);
    expect(drawsIn(1000)).toBe(0);
  });

  it('goes idle with its rainbow held on, but not during a sweep or a fading halo', () => {
    start();
    link.focus();
    rig.halo = 0.5;
    vi.advanceTimersByTime(32_000);
    expect(drawsIn(500)).toBeGreaterThan(8);
    rig.halo = 0;
    const hue = last().voices[0] as { elapsed: number };
    hue.elapsed = LEAVE + 10;
    expect(drawsIn(1000)).toBeGreaterThan(15);
    hue.elapsed = SHADE;
    vi.advanceTimersByTime(700);
    expect(drawsIn(1000)).toBe(0);
    const clock = last().clock as Transport;
    const rested = clock.now;
    vi.advanceTimersByTime(5000);
    window.dispatchEvent(new Event('keydown'));
    vi.advanceTimersByTime(100);
    expect(clock.now - rested).toBeLessThan(200);
    expect(clock.now).toBeGreaterThan(rested);
  });

  it('draws a seek at once, focused or not', () => {
    start();
    vi.advanceTimersByTime(1000);
    const clock = last().clock as Transport;
    let before = last().draws;
    clock.seek(500);
    expect(last().draws).toBeGreaterThan(before);
    blur();
    vi.advanceTimersByTime(1000);
    before = last().draws;
    clock.seek(400);
    expect(last().draws).toBeGreaterThan(before);
  });
});

it('settles on Home, and draws a focus or a seek there while its clock stands still', () => {
  const clock = transport({ history: { ms: 5000, tape: createHistory } });
  clock.sync(0);
  clock.sync(100);
  const shared = shareLogoClock(clock, () => 0);
  try {
    start();
    vi.advanceTimersByTime(1000);
    expect(drawsIn(500)).toBe(0);
    link.focus();
    expect(drawsIn(50)).toBeGreaterThan(0);
    vi.advanceTimersByTime(700);
    const before = last().draws;
    clock.seek(50);
    expect(last().draws).toBeGreaterThan(before);
    vi.advanceTimersByTime(700);
    blur();
    expect(drawsIn(SETTLE + 50)).toBeGreaterThan(5);
    expect(last().mix?.gain).toBe(0);
    expect(clock.now).toBe(50);
    const rested = last().draws;
    clock.seek(20);
    expect(last().draws).toBeGreaterThan(rested);
  } finally {
    shared.close();
  }
});

it('stays stopped when its first draw stops it', () => {
  const canvas = link.appendChild(document.createElement('canvas'));
  stop = playLogo(canvas, () => stop());
  vi.advanceTimersByTime(5000);
  expect(last().draws).toBe(1);
  expect(last().destroyed).toBe(true);
  expect(link.querySelectorAll('canvas')).toHaveLength(1);
});

it('lights its halo only where the pointer has said it is', () => {
  sized();
  const matches = vi.spyOn(link, 'matches').mockImplementation((q) => q === ':hover');
  start();
  expect(rainbow()).toBe(true);
  expect(rig.near.at(-1)).toBe(0);
  point('pointermove', { clientX: 1, clientY: 0.5 });
  expect(rig.near.at(-1)).toBe(1);
  // A sign made again keeps the halo.
  setMedia('(prefers-color-scheme: dark)', true);
  expect(rig.signs).toHaveLength(2);
  expect(rig.near.at(-1)).toBe(1);
  matches.mockRestore();
});

it('moves its halo to where the pointer enters', () => {
  sized();
  start();
  point('pointerenter', { clientX: 1, clientY: 0.5 });
  expect(rig.around).toEqual({ x: 0.5, y: 0, r: 5 });
  point('pointerleave');
  point('pointerenter', { clientX: 1.5, clientY: 0.5 });
  expect(rig.around).toEqual({ x: 1, y: 0, r: 5 });
  expect(rig.near.at(-1)).toBe(1);
});

it('stops drawing while Home’s clock stands still, and goes on when the player moves it', () => {
  const clock = transport();
  clock.sync(0);
  const shared = shareLogoClock(clock, () => 0);
  try {
    start();
    vi.advanceTimersByTime(1000);
    const sign = last();
    const still = sign.draws;
    vi.advanceTimersByTime(1000);
    expect(still).toBeGreaterThan(0);
    expect(sign.draws).toBe(still);
    shared.moving();
    clock.sync(100);
    vi.advanceTimersByTime(100);
    expect(sign.draws).toBeGreaterThan(still);
  } finally {
    shared.close();
  }
});

it('follows a paused scrub forward onto a frame Home has not played', () => {
  const rise = patch<string, { x: number }>(1000, (p) => ({ x: p }), { writes: ['x'] });
  const player = new Player(
    {
      kit: kit<{ x: number }>({ x: sum() }),
      subjects: () => ['s'],
      voices: () => [{ name: 'rise', color: 'v1', spec: { patch: rise, subjects: ['s'] } }],
      ledger: { subject: () => 's', channels: ['x'] },
      attach(_mix, _config, _handles, clock) {
        if (clock === undefined) throw new Error('expected a shared clock');
        return shareLogoClock(clock, () => 0);
      },
    },
    {},
    { name: 'logo-scrub', duration: 1000 },
  );
  try {
    player.at(0, true);
    start();
    vi.advanceTimersByTime(500);
    player.halt();
    vi.advanceTimersByTime(1000);
    const sign = last();
    const still = sign.draws;
    vi.advanceTimersByTime(500);
    expect(sign.draws).toBe(still);
    player.seek(10 * FRAME);
    vi.advanceTimersByTime(100);
    expect(sign.draws).toBeGreaterThan(still);
  } finally {
    player.close();
  }
});

it('makes a rejoined sign on a fresh canvas, keeping the old one until the new one draws', () => {
  start();
  vi.advanceTimersByTime(50);
  const old = last();
  const clock = transport();
  clock.sync(0);
  const { close: disconnect } = shareLogoClock(clock, () => 0);
  try {
    const next = last();
    expect(next).not.toBe(old);
    expect(next.canvas).not.toBe(old.canvas);
    expect(old.destroyed).toBe(false);
    expect(old.canvas.isConnected).toBe(true);
    clock.sync(50);
    vi.advanceTimersByTime(50);
    expect(next.draws).toBeGreaterThan(0);
    expect(old.destroyed).toBe(true);
    expect(old.canvas.isConnected).toBe(false);
    expect(link.querySelectorAll('canvas')).toHaveLength(1);
  } finally {
    disconnect();
  }
});

it('does not idle just because wall time passes while the logo clock is paused', () => {
  rig.active = { start: 14_000, ms: 0 };
  start();
  const clock = last().clock;
  if (!clock) throw new Error('missing logo clock');
  clock.rate = 0;
  vi.advanceTimersByTime(31_000);
  const draws = last().draws;
  vi.advanceTimersByTime(100);
  expect(last().draws).toBeGreaterThan(draws);
});

describe('a logo made again', () => {
  /** Whether the link holds these canvases and no other, in order. */
  const holds = (...canvases: (HTMLCanvasElement | undefined)[]) => {
    const all = link.querySelectorAll('canvas');
    return all.length === canvases.length && canvases.every((canvas, i) => canvas === all[i]);
  };
  const theme = (dark: boolean) => setMedia('(prefers-color-scheme: dark)', dark);

  it('keeps the sign that has drawn through a second change before a frame', () => {
    start();
    vi.advanceTimersByTime(50);
    const [drawn] = rig.signs;
    theme(true);
    theme(false);
    const [, second, third] = rig.signs;
    expect(drawn?.destroyed).toBe(false);
    expect(second?.destroyed).toBe(true);
    expect(holds(drawn?.canvas, third?.canvas)).toBe(true);
    vi.advanceTimersByTime(50);
    expect(drawn?.destroyed).toBe(true);
    expect(holds(third?.canvas)).toBe(true);
  });

  it('keeps the drawn sign when its replacement cannot be made, and can try again', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    start();
    vi.advanceTimersByTime(50);
    const [drawn] = rig.signs;
    if (drawn?.voices[0]) drawn.voices[0].elapsed = 77;
    rig.refuse = new Error('no context');
    theme(true);
    expect(error).toHaveBeenCalledWith(new Error('no context'));
    expect(drawn?.destroyed).toBe(false);
    expect(holds(drawn?.canvas)).toBe(true);
    expect(logoAt()).toBe(77);
    theme(false);
    vi.advanceTimersByTime(50);
    expect(drawn?.destroyed).toBe(true);
    expect(holds(last().canvas)).toBe(true);
    expect(last().sought).toBe(77);
  });

  it('leaves the canvas it was given in place on teardown', () => {
    start();
    const given = last().canvas;
    vi.advanceTimersByTime(50);
    theme(true);
    vi.advanceTimersByTime(50);
    expect(holds(given)).toBe(false);
    theme(false);
    stop();
    expect(holds(given)).toBe(true);
    expect(rig.signs.every((sign) => sign.destroyed)).toBe(true);
  });

  it('stays up when its canvas loses its context and draws again', () => {
    start();
    vi.advanceTimersByTime(50);
    last().canvas.dispatchEvent(new Event('webglcontextlost'));
    last().canvas.dispatchEvent(new Event('webglcontextrestored'));
    vi.advanceTimersByTime(50);
    expect(last().destroyed).toBe(false);
    expect(holds(last().canvas)).toBe(true);
  });
});
