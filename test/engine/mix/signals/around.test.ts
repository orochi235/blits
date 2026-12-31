import { createHistory as tape } from '@weasel-js/history';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { eachBall } from '../../../../src/engine/mix/signals/around.js';
import {
  curve,
  gate,
  input,
  keys,
  kit,
  last,
  level,
  mixHex,
  mul,
  patch,
  peak,
  mix as plain,
  sum,
  tween,
} from '../../../../src/index.js';
import type { Ball, Circle, Easing, Handle, Signal } from '../../../../src/types.js';

type Dot = { seed: number; x: number; y: number };
type Pose = { gain: number; color?: number };

const K = kit<Pose>({ gain: mul(), color: last({ lerp: mixHex }) });
const SIDE = 20;

const flicker = () =>
  patch<Dot, Pose>(
    180,
    (ph, s) => ({ gain: 0.2 + 0.8 * Math.abs(Math.sin(ph * Math.PI + s.seed)) }),
    {
      writes: ['gain'],
    },
  );
const glowPatch = () =>
  patch<Dot, Pose>(1000, () => ({ gain: 1.5, color: 0xffe08a }), { writes: ['gain', 'color'] });

/** What `around` stands for, written by hand over the subjects' own fields. */
const byHand =
  (area: Circle, ease: Easing = 'linear'): Signal<Dot> =>
  (s) => {
    const shape = curve(ease);
    const dx = s.x - area.x;
    const dy = s.y - area.y;
    const d2 = dx * dx + dy * dy;
    if (area.r === 0) return dx === 0 && dy === 0 ? shape(1) : 0;
    return area.r > 0 && d2 <= area.r * area.r ? shape(1 - Math.sqrt(d2) / area.r) : 0;
  };

interface Way {
  lanes: boolean;
  ease?: Easing;
  moving?: boolean;
  pull?: boolean;
  /** Names its subjects. */
  named?: boolean;
  /** Plays in a role beside a voice of constant weight, which a laned role may run inline. */
  role?: boolean;
  apart?: boolean;
  /** The signal written by hand plays unbounded, with no `within`: what a bound must not change. */
  free?: boolean;
  /** Cues the glow before `plot`, which binds it to its circle once called. */
  late?: boolean;
}

/** Each frame's reads, and the glow's weight for every subject, weighted by `around` or by hand. */
function play(way: Way, mine: boolean, frames = 50): unknown[] {
  const m = plain<Dot, Pose>(K, { lanes: way.lanes });
  const dots: Dot[] = Array.from({ length: SIDE * SIDE }, (_, j) => ({
    seed: j * 0.37,
    x: j % SIDE,
    y: Math.floor(j / SIDE),
  }));
  const xy = new Float64Array(dots.length * 2);
  const write = () =>
    dots.forEach((d, j) => {
      xy[2 * j] = d.x;
      xy[2 * j + 1] = d.y;
    });
  write();
  const area = { x: 0, y: 0, r: 4 };
  const cueGlow = (): Handle<Dot> =>
    m.cue({
      patch: glowPatch(),
      loop: true,
      ...(mine
        ? { weight: m.around(area, way.ease === undefined ? {} : { ease: way.ease }) }
        : { weight: byHand(area, way.ease), ...(way.free ? {} : { within: area }) }),
      ...(way.named ? { subjects: dots } : {}),
      ...(way.role ? { role: 'lit' } : {}),
    });
  const other = () =>
    m.cue({
      patch: patch<Dot, Pose>(1000, () => ({ gain: 0.5, color: 0x3060ff }), {
        writes: ['gain', 'color'],
      }),
      loop: true,
      weight: 0.4,
      role: 'lit',
    });
  // Apart, another voice sits between the role's members, so a fill gathers it in a pass of its own.
  if (way.role && way.apart) other();
  m.cue({ patch: flicker(), loop: true });
  if (way.role && !way.apart) other();
  const early = way.late && mine ? cueGlow() : undefined;
  if (early) {
    // A frame read before the positions come, where `around` gives every subject 0.
    m.sync(0);
    for (const d of dots) m.probe(d);
    expect(bounds(m)).toBe(0);
  }
  m.plot(dots, xy, { cell: 3 });
  const glow = early ?? cueGlow();
  if (early || mine) expect(bounds(m)).toBe(1);
  const cols = { gain: new Float64Array(dots.length), color: new Float64Array(dots.length) };
  const seen: unknown[] = [];
  for (let f = 0; f < frames; f++) {
    area.x = SIDE / 2 + (SIDE / 3) * Math.cos(f / 9);
    area.y = SIDE / 2 + (SIDE / 3) * Math.sin(f / 9);
    area.r = 4 + 2 * Math.sin(f / 13);
    if (way.moving) {
      dots.forEach((d, j) => {
        d.x = (j % SIDE) + 1.5 * Math.sin(f / 5 + j);
        d.y = Math.floor(j / SIDE) + 1.5 * Math.cos(f / 7 + j);
      });
      write();
      m.moved();
    }
    m.sync(f * 16.7);
    if (way.pull) {
      m.pull(dots, cols);
      seen.push(Array.from(cols.gain), Array.from(cols.color));
    } else seen.push(dots.map((d) => structuredClone(m.probe(d))));
    seen.push(dots.map((d) => glow.weightOf(d)));
  }
  return seen;
}

/** How many of the mix's voices are bounded to a circle. */
const bounds = (m: unknown): number =>
  (m as { cued: { bound: unknown }[] }).cued.filter((v) => v.bound !== null).length;

const agree = (way: Way) => {
  const hand = play(way, false);
  const mine = play(way, true);
  for (let i = 0; i < hand.length; i++) expect(mine[i], `read ${i}`).toStrictEqual(hand[i]);
};

describe('around reads as the same signal written by hand and cued within its circle', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });
  for (const lanes of [true, false]) {
    const on = lanes ? 'lanes on' : 'lanes off';
    it(`linear, probed, ${on}`, () => agree({ lanes }));
    it(`linear, read by pull, ${on}`, () => agree({ lanes, pull: true }));
    it(`ease-out, subjects moving, ${on}`, () => agree({ lanes, ease: 'ease-out', moving: true }));
    it(`a bezier, read by pull, moving, ${on}`, () =>
      agree({ lanes, ease: { bezier: [0.3, 0, 0.2, 1] }, pull: true, moving: true }));
    it(`steps, which leave a hard edge, ${on}`, () =>
      agree({ lanes, ease: { steps: 1, jump: 'start' } }));
    it(`as the signal unbounded, ${on}`, () => agree({ lanes, free: true, moving: true }));
    it(`on a voice naming its subjects, ${on}`, () =>
      agree({ lanes, named: true, free: true, moving: true }));
    it(`on a voice naming its subjects, read by pull, ${on}`, () =>
      agree({ lanes, named: true, free: true, pull: true }));
    it(`in a role, ${on}`, () => agree({ lanes, role: true, free: true, moving: true }));
    it(`in a role, read by pull, ${on}`, () =>
      agree({ lanes, role: true, free: true, pull: true }));
    it(`in a role whose members are apart, ${on}`, () =>
      agree({ lanes, role: true, apart: true, free: true, moving: true }));
    it(`in a role on a voice naming its subjects, ${on}`, () =>
      agree({ lanes, role: true, named: true, free: true }));
    it(`cued before plot, bound once plot is called, ${on}`, () =>
      agree({ lanes, late: true, moving: true }));
    it(`cued before plot and read by pull, ${on}`, () => agree({ lanes, late: true, pull: true }));
    it(`never warns that its circle clips it, ${on}`, () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      play({ lanes, ease: { steps: 1, jump: 'start' }, pull: true }, true);
      expect(warn).not.toHaveBeenCalled();
    });
  }
});

describe('around', () => {
  it('reads 0 for a subject with no position, and before any plot', () => {
    const m = plain<Dot, Pose>(K);
    const area = { x: 0, y: 0, r: 2 };
    const glow = m.around(area);
    const a = { seed: 0, x: 0, y: 0 };
    const setting = {} as never;
    expect(glow(a, setting)).toBe(0);
    m.plot([a], new Float64Array([0.5, 0]));
    expect(glow(a, setting)).toBe(0.75);
    expect(glow({ seed: 1, x: 0, y: 0 }, setting)).toBe(0);
    const h = m.cue({ patch: glowPatch(), weight: glow, loop: true });
    m.sync(0);
    m.probe(a);
    expect(h.weightOf(a)).toBe(0.75);
  });
  it('refuses a circle that is not one', () => {
    const m = plain<Dot, Pose>(K);
    expect(() => m.around(null as never)).toThrow(/around takes a ball/);
  });
});

describe('a ball moved between two probes of one frame', () => {
  // The signal reads the ball live; the bound it implies stands as the frame found it.
  for (const kind of ['tween', 'keys'] as const)
    for (const resync of [false, true])
      for (const named of [false, true])
        it(`reads the same lanes on or off: ${kind}, resync ${resync}, named ${named}`, () => {
          const read = (lanes: boolean) => {
            const m = plain<{ id: number }, { x: number }>(kit({ x: sum() }), { lanes });
            const parts = Array.from({ length: 4 }, (_, id) => ({ id }));
            m.plot(parts, new Float64Array([0, 0, 1, 0, 2, 0, 3, 0]));
            const ball = { x: 0, y: 0, r: 2 };
            m.sync(1000);
            m.cue({
              patch:
                kind === 'tween'
                  ? tween<{ id: number }, { x: number }>('x', { from: 1, to: 1, ms: 300 })
                  : keys<{ id: number }, { x: number }>(1000, [{ at: 0, delta: { x: 1 } }]),
              weight: m.around(ball),
              loop: true,
              ...(named ? { subjects: parts } : {}),
            });
            const out: number[] = [];
            for (const t of [1100, 1200]) {
              m.sync(t);
              for (const p of parts) out.push(m.probe(p).x);
            }
            ball.x = 3;
            if (resync) m.sync(1200);
            for (const p of parts) out.push(m.probe(p).x);
            m.sync(1300);
            for (const p of parts) out.push(m.probe(p).x);
            return out;
          };
          expect(read(true)).toEqual(read(false));
        });

  // Taken as its own voice was read, the ball showed at once with lanes off and a frame late with them on.
  it.each([true, false])(
    'is taken at the frame’s first read, of any subject: lanes %s',
    (lanes) => {
      const m = plain<{ id: number }, { x: number }>(kit({ x: sum() }), { lanes });
      const [a, b] = [{ id: 0 }, { id: 1 }];
      m.plot([a, b], new Float64Array([0, 0, 40, 0]));
      const ball = { x: 40, y: 0, r: 3 };
      m.cue({
        patch: keys<{ id: number }, { x: number }>(1000, [{ at: 0, delta: { x: 1 } }]),
        weight: m.around(ball),
        subjects: [b],
        loop: true,
      });
      m.sync(0);
      expect([m.probe(a).x, m.probe(b).x]).toEqual([0, 1]);
      ball.x = 500;
      m.sync(16);
      expect([m.probe(a).x, m.probe(b).x]).toEqual([0, 0]);
      m.sync(32);
      m.probe(a);
      ball.x = 40;
      expect(m.probe(b).x).toBe(0);
      m.sync(48);
      expect(m.probe(b).x).toBe(1);
    },
  );

  // A voice cued onto lanes that already run is laned without a full qualify.
  for (const named of [false, true])
    it(`reads the same lanes on or off for a voice cued onto running lanes (named ${named})`, () => {
      const read = (lanes: boolean) => {
        const m = plain<{ id: number }, { x: number }>(kit({ x: mul() }), { lanes });
        const parts = Array.from({ length: 10 }, (_, id) => ({ id }));
        const xy = new Float64Array(20);
        for (let j = 0; j < 10; j++) {
          xy[2 * j] = j % 7;
          xy[2 * j + 1] = Math.floor(j / 7);
        }
        m.plot(parts, xy);
        const ball = { x: 3, y: 3, r: 2.5 };
        m.cue({
          patch: tween<{ id: number }, { x: number }>('x', { from: 0.7, to: 0.7, ms: 100 }),
          subjects: [parts[0] as { id: number }],
          start: 200,
        });
        m.sync(0);
        m.probe(parts[9] as { id: number });
        m.sync(16);
        m.cue({
          patch: tween<{ id: number }, { x: number }>('x', {
            from: (s) => 1.7 + s.id * 0.01,
            to: 0.35,
            ms: 400,
          }),
          weight: m.around(ball),
          ...(named ? { subjects: parts } : {}),
        });
        m.probe(parts[2] as { id: number });
        m.probe(parts[9] as { id: number });
        m.sync(32);
        const out = [m.probe(parts[2] as { id: number }).x];
        ball.x = 0.5;
        ball.y = 7;
        ball.r = 4;
        out.push(m.probe(parts[9] as { id: number }).x);
        return out;
      };
      expect(read(true)).toEqual(read(false));
    });
});

describe('a ball read through a combinator', () => {
  // Lanes watch every ball a weight reads, not only a bare `around`'s.
  for (const wrap of ['peak', 'gate', 'input', 'blend'] as const)
    it(`reads the same lanes on or off when the ball moves between probes: ${wrap}`, () => {
      const read = (lanes: boolean) => {
        type P = { id: number };
        const m = plain<P, { x: number }>(kit({ x: sum() }), { lanes });
        const parts = Array.from({ length: 4 }, (_, id) => ({ id }));
        m.plot(parts, new Float64Array([0, 0, 1, 0, 2, 0, 3, 0]));
        const ball = { x: 0, y: 0, r: 2 };
        const near = m.around(ball);
        const one = keys<P, { x: number }>(1000, [{ at: 0, delta: { x: 1 } }]);
        m.sync(1000);
        if (wrap === 'blend')
          m.blend([one, keys<P, { x: number }>(1000, [])], near, { loop: true });
        else
          m.cue({
            patch: one,
            loop: true,
            weight:
              wrap === 'peak'
                ? peak(near, level(0))
                : wrap === 'gate'
                  ? gate(near, 0.25)
                  : input((s, setting) => near(s, setting) * 0.5, [near]),
          });
        const out: number[] = [];
        for (const t of [1100, 1200]) {
          m.sync(t);
          out.push(...parts.map((p) => m.probe(p).x));
        }
        ball.x = 3;
        out.push(...parts.map((p) => m.probe(p).x));
        return out;
      };
      expect(read(true)).toEqual(read(false));
    });
});

describe('a patch inside a bounded fill probing another subject', () => {
  // The fill reads its own subject's place without a lookup; another subject's must not get it.
  for (const lanes of [true, false])
    it(`reads that subject's around weights at its own place (lanes ${lanes ? 'on' : 'off'})`, () => {
      type S = { id: number };
      type P = { g: number; h: number };
      const m = plain<S, P>(kit({ g: sum(), h: sum() }), { lanes });
      const ss = Array.from({ length: 10 }, (_, id) => ({ id }));
      const xy = new Float64Array(20);
      for (let i = 0; i < 10; i++) xy[2 * i] = i;
      m.plot(ss, xy);
      const leader = ss[9] as S;
      m.cue({
        patch: patch<S, P>(0, () => ({ g: 1 }), { writes: ['g'] }),
        weight: m.around({ x: 9, r: 1.5 }),
      });
      m.cue({
        patch: patch<S, P>(0, () => ({ h: m.probe(leader).g }), { writes: ['h'] }),
        weight: m.around({ x: 0, r: 3 }),
      });
      for (const t of [0, 16, 32]) {
        m.sync(t);
        expect(ss.slice(0, 4).map((s) => +m.probe(s).h.toFixed(3))).toEqual([1, 0.667, 0.333, 0]);
      }
    });
});

it('uses the source mix’s places when an around signal weighs another mix', () => {
  const source = plain<Dot, Pose>(K);
  const receiver = plain<Dot, Pose>(K);
  const dot = { seed: 0, x: 0, y: 0 };
  source.plot([dot], Float64Array.of(0, 0));
  receiver.plot([dot], Float64Array.of(10, 0));
  receiver.cue({ patch: glowPatch(), weight: source.around({ x: 0, y: 0, r: 2 }) });
  receiver.sync(0);
  expect(receiver.probe(dot).gain).toBe(1.5);
  expect(bounds(receiver)).toBe(0);
});

it('clamps overshooting easing before composing the weight with another signal', () => {
  const m = plain<Dot, Pose>(K);
  const dot = { seed: 0, x: 1, y: 0 };
  m.plot([dot], Float64Array.of(1, 0));
  const signal = m.around({ x: 0, y: 0, r: 2 }, { ease: { linear: [0, 1.2, 1] } });
  const share = input<Dot>((s, setting) => (signal(s, setting) === 1 ? 1 : 0), [signal]);
  m.cue({ patch: glowPatch(), weight: share });
  m.sync(0);
  expect(m.probe(dot).gain).toBe(1.5);
});

it('visits a shared signal dependency only once', () => {
  const m = plain<Dot, Pose>(K);
  const left = { x: 0, r: 2 };
  const right = { x: 1, r: 2 };
  let a = m.around(left);
  let b = m.around(right);
  for (let i = 0; i < 12; i++) {
    const [first, second] = [a, b];
    a = input((subject, setup) => first(subject, setup), [first, second]);
    b = input((subject, setup) => second(subject, setup), [first, second]);
  }
  const found: Ball[] = [];
  eachBall(a, (ball) => found.push(ball));
  expect(found).toHaveLength(2);
  expect(found).toContain(left);
  expect(found).toContain(right);
});

describe.each(['moved', 'put'] as const)('%s between reads in one frame', (edit) => {
  it('refills the blend at the new position', () => {
    const m = plain<Dot, { x: number }>(kit({ x: sum() }));
    const dots = Array.from({ length: 16 }, (_, seed) => ({ x: 0, y: 0, seed }));
    const dot = dots[0] as Dot;
    const xy = new Float64Array(dots.length * 2);
    m.plot(dots, xy);
    m.blend(
      [keys(1000, [{ at: 0, delta: { x: 0 } }]), keys(1000, [{ at: 0, delta: { x: 10 } }])],
      m.around({ x: 0, y: 0, r: 2 }),
      { loop: true },
    );
    for (const t of [0, 16, 32]) {
      m.sync(t);
      for (const subject of dots) expect(m.probe(subject).x).toBe(10);
    }
    if (edit === 'moved') {
      xy[0] = 1;
      m.moved();
    } else m.put(dot, 1, 0);
    expect(m.probe(dot).x).toBe(5);
  });

  it('refreshes the bounds as the subject and circle center move together', () => {
    const m = plain<Dot, Pose>(K);
    const dot = { x: 0, y: 0, seed: 0 };
    const xy = Float64Array.of(0, 0);
    const area = { x: 0, y: 0, r: 2 };
    m.plot([dot], xy);
    m.cue({ patch: glowPatch(), weight: m.around(area), loop: true });
    m.sync(0);
    expect(m.probe(dot).gain).toBe(1.5);
    area.x = 10;
    if (edit === 'moved') {
      xy[0] = 10;
      m.moved();
    } else m.put(dot, 10, 0);
    expect(m.probe(dot).gain).toBe(1.5);
  });
});

it.each([true, false])(
  'refreshes a same-frame spatial blend when only its ball moves, lanes %s',
  (lanes) => {
    const m = plain<Dot, { x: number }>(kit({ x: sum() }), { lanes });
    const dots = Array.from({ length: 16 }, (_, seed) => ({ x: 0, y: 0, seed }));
    const dot = dots[0] as Dot;
    const ball = { x: 0, r: 2 };
    m.plot(dots, new Float64Array(dots.length * 2));
    m.blend(
      [keys(1000, [{ at: 0, delta: { x: 0 } }]), keys(1000, [{ at: 0, delta: { x: 10 } }])],
      m.around(ball),
      { loop: true },
    );
    for (const t of [0, 16, 32]) {
      m.sync(t);
      for (const subject of dots) expect(m.probe(subject).x).toBe(10);
    }
    ball.x = 1;
    expect(m.probe(dot).x).toBe(5);
  },
);

it('rechecks a laned around signal when its source moves without syncing the receiver', () => {
  type XY = { x: number };
  const chan = kit<XY>({ x: sum() });
  const source = plain<Dot, XY>(chan);
  const receiver = plain<Dot, XY>(chan);
  const dot = { seed: 0, x: 0, y: 0 };
  source.plot([dot], Float64Array.of(0, 0));
  receiver.cue({
    patch: keys<Dot, XY>(200, [{ at: 0, delta: { x: 1 } }]),
    weight: source.around({ x: 0, r: 2 }),
    loop: true,
  });
  for (let frame = 0; frame < 5; frame++) {
    receiver.sync(frame * 16);
    expect(receiver.probe(dot).x).toBe(1);
  }
  source.put(dot, 10);
  expect(receiver.probe(dot).x).toBe(0);
});

it('keeps a nested live probe out of a historical spatial view', () => {
  type XY = { x: number };
  const m = plain<Dot, XY>(kit({ x: sum() }), { lanes: false, history: { ms: 100, tape } });
  const dot = { seed: 0, x: 0, y: 0 };
  const observer = { seed: 1, x: 0, y: 0 };
  m.plot([dot], Float64Array.of(0, 0));
  m.cue({
    patch: patch<Dot, XY>(0, () => ({ x: 1 }), { writes: ['x'] }),
    weight: peak(m.around({ x: 0, r: 2 })),
    subjects: [dot],
  });
  m.cue({
    patch: patch<Dot, XY>(0, () => ({ x: m.probe(dot).x }), { writes: ['x'] }),
    subjects: [observer],
  });
  m.sync(0);
  expect(m.probe(dot).x).toBe(1);
  m.sync(16);
  m.drop(dot);
  m.sync(32);
  expect(m.probe(dot).x).toBe(0);
  expect(m.project(0).probe(observer).x).toBe(0);
});

it('leaves a role at its first showing member while a bounded member waits', () => {
  const m = plain<Dot, Pose>(K, { lanes: false });
  const dot = { x: 0, y: 0, seed: 0 };
  const color = (value: number) =>
    patch<Dot, Pose>(100, () => ({ color: value }), { writes: ['color'] });
  m.plot([dot], Float64Array.of(10, 0));
  m.sync(0);
  m.cue({
    patch: color(0xff0000),
    role: 'glow',
    stagger: () => 30,
    weight: m.around({ x: 0, r: 2 }),
  });
  m.cue({ patch: color(0x00ff00) });
  m.cue({ patch: color(0x0000ff), role: 'glow' });
  m.sync(10);
  expect(m.probe(dot).color).toBe(0x0000ff);
});

it.each([true, false])(
  'keeps the first blend member outside the selector ball, lanes %s',
  (lanes) => {
    for (const count of [1, 2]) {
      const m = plain<Dot, { x: number }>(kit({ x: sum() }), { lanes });
      const dot = { x: 3, y: 0, seed: 0 };
      const first = keys(1000, [{ at: 0, delta: { x: 4 } }]);
      const second = keys(1000, [{ at: 0, delta: { x: 9 } }]);
      m.blend(count === 1 ? [first] : [first, second], m.around({ x: 0, r: 2 }));
      m.plot([dot], Float64Array.of(3, 0));
      m.sync(0);
      expect(m.probe(dot).x).toBe(4);
    }
  },
);

it.each([true, false])(
  'keeps the center weight when an around ball shrinks to zero, lanes %s',
  (lanes) => {
    const m = plain<Dot, Pose>(K, { lanes });
    const center = { x: 0, y: 0, seed: 0 };
    const near = { x: 1e-200, y: 0, seed: 1 };
    const area = { x: 0, r: 2 };
    m.plot([center, near], Float64Array.of(0, 0, near.x, 0));
    m.cue({ patch: glowPatch(), weight: m.around(area) });
    m.sync(0);
    expect(m.probe(center).gain).toBe(1.5);
    area.r = 0;
    m.sync(16);
    expect(m.probe(center).gain).toBe(1.5);
    expect(m.probe(near).gain).toBe(1);
  },
);

it.each([true, false])(
  'ignores ball motion along axes absent from its source, lanes %s',
  (lanes) => {
    for (const axes of [1, 2, 3] as const) {
      const m = plain<Dot, { x: number }>(kit({ x: sum() }), { lanes });
      const dot = { x: 0, y: 0, seed: 0 };
      m.plot([dot], new Float64Array(axes), { axes });
      const ball = { x: 0, y: 0, z: 0, r: 2 };
      const near = m.around(ball);
      let reads = 0;
      const selector = input(
        (s: Dot, setting: Parameters<Signal<Dot>>[1]) => {
          reads++;
          return near(s, setting);
        },
        [near],
      );
      m.blend(
        [keys(1000, [{ at: 0, delta: { x: 0 } }]), keys(1000, [{ at: 0, delta: { x: 10 } }])],
        selector,
      );
      m.sync(0);
      expect(m.probe(dot).x).toBe(10);
      const before = reads;
      ball.z = 1;
      expect(m.probe(dot).x).toBe(axes === 3 ? 5 : 10);
      expect(reads - before).toBe(axes === 3 ? 1 : 0);
    }
  },
);

it('keeps a nested live handle read out of a historical spatial view', () => {
  type XY = { x: number };
  const m = plain<Dot, XY>(kit({ x: sum() }), { lanes: false, history: { ms: 100, tape } });
  const dot = { seed: 0, x: 0, y: 0 };
  const observer = { seed: 1, x: 0, y: 0 };
  const moving = { seed: 2, x: 0, y: 0 };
  const motion = m.cue({
    patch: tween<Dot, XY>('x', { from: 0, to: 10, ms: 100 }),
    subjects: [moving],
  });
  let landing: [boolean, number] | undefined;
  m.plot([dot], Float64Array.of(0, 0));
  const handle = m.cue({
    patch: patch<Dot, XY>(1000, (_, _subject, setting) => ({ x: setting.weight }), {
      writes: ['x'],
      velocity: () => ({ x: 0 }),
    }),
    weight: peak(m.around({ x: 0, r: 2 })),
    subjects: [dot],
  });
  m.cue({
    patch: patch<Dot, XY>(
      0,
      () => {
        landing = [motion.landed, motion.landsIn];
        return { x: Number(handle.read(dot, 10)?.value) };
      },
      { writes: ['x'] },
    ),
    subjects: [observer],
  });
  m.sync(0);
  expect(m.probe(dot).x).toBe(1);
  m.probe(moving);
  m.sync(16);
  m.drop(dot);
  m.sync(32);
  expect(handle.read(dot, 10)?.value).toBe(0);
  const liveLanding = [motion.landed, motion.landsIn];
  expect(liveLanding[0]).toBe(false);
  expect(liveLanding[1]).toBeGreaterThan(0);
  expect(m.project(0).probe(observer).x).toBe(0);
  expect(landing).toEqual(liveLanding);
});

it.each([true, false])('ignores signed zero changes in ball geometry, lanes %s', (lanes) => {
  const m = plain<Dot, { x: number }>(kit({ x: sum() }), { lanes });
  const dot = { x: 0, y: 0, seed: 0 };
  m.plot([dot], Float64Array.of(0, 0));
  const ball = { x: -0, r: 2 };
  const near = m.around(ball);
  let reads = 0;
  const by = input(
    (s: Dot, setting: Parameters<Signal<Dot>>[1]) => {
      reads++;
      return near(s, setting);
    },
    [near],
  );
  m.blend(
    [keys(1000, [{ at: 0, delta: { x: 0 } }]), keys(1000, [{ at: 0, delta: { x: 10 } }])],
    by,
  );
  m.sync(0);
  expect(m.probe(dot).x).toBe(10);
  const before = reads;
  ball.x = 0;
  expect(m.probe(dot).x).toBe(10);
  expect(reads).toBe(before);
});

it.each([true, false])('includes the rounded radius at a hard edge, lanes %s', (lanes) => {
  const m = plain<Dot, { x: number }>(kit({ x: sum() }), { lanes });
  const dot = { x: 1, y: 1, seed: 0 };
  m.plot([dot], Float64Array.of(1, 1, 1), { axes: 3 });
  m.cue({
    patch: keys(1000, [{ at: 0, delta: { x: 1 } }]),
    weight: m.around({ x: 0, r: Math.sqrt(3) }, { ease: { steps: 1, jump: 'start' } }),
  });
  m.sync(0);
  expect(m.probe(dot).x).toBe(1);
});
