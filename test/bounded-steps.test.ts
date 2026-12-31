import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { type MixOptions, mix, type Patch, type Signal, slew, sum } from '../src/index.js';

interface Dot {
  near: number;
}
interface Pose {
  x: number;
}
const flat: Patch<Dot, Pose> = {
  form: 'fn',
  duration: Number.POSITIVE_INFINITY,
  writes: ['x'],
  at: () => ({ x: 1 }),
};
const taped = { history: { ms: 1e6, tape: createHistory } };
const kinds: [string, MixOptions][] = [
  ['with lanes', {}],
  ['without lanes', { lanes: false } as MixOptions],
  ['with history', taped],
];

/** A mix whose ball holds the one subject while `near`, and what its weight signal was given. */
const made = (opts: MixOptions, bounded: boolean) => {
  const m = mix<Dot, Pose>({ x: sum() }, opts);
  const dot: Dot = { near: 0 };
  const ball = { x: 0, y: 0, r: 0 };
  m.place(dot);
  m.put(dot, 5, 0);
  const seen: [number, number][] = [];
  const level = slew<Dot>((d) => d.near, { riseMs: 1000, fallMs: 1000, from: 0 });
  const weight: Signal<Dot> = (d, s) => {
    if (!(d.near > 0)) return 0;
    seen.push([s.timestamp, s.dt]);
    return level(d, s);
  };
  m.cue({ patch: flat, weight, ...(bounded && { within: ball }) });
  const at = (t: number, near: number) => {
    dot.near = near;
    ball.r = near > 0 ? 10 : 0;
    m.sync(t);
    return m.probe(dot).x;
  };
  return { m, dot, ball, at, seen };
};

describe.each(kinds)('a bounded weight that keeps state, %s', (_, opts) => {
  const both = (run: (r: ReturnType<typeof made>) => number[]) => {
    const free = made(opts, false);
    const held = made(opts, true);
    expect(run(held)).toEqual(run(free));
    expect(held.seen).toEqual(free.seen);
  };

  it('steps one frame as a subject comes back inside', () => {
    both(({ at }) => {
      const out: number[] = [];
      for (let t = 0; t <= 800; t += 20) out.push(at(t, t < 200 || t >= 600 ? 1 : 0));
      return out;
    });
  });

  it('steps one frame as a subject first comes inside', () => {
    both(({ at }) => {
      const out: number[] = [];
      for (let t = 0; t <= 800; t += 20) out.push(at(t, t >= 600 ? 1 : 0));
      return out;
    });
  });

  it('counts from the last read of a subject not read every frame', () => {
    both(({ m, at, dot }) => {
      const out: number[] = [];
      for (let t = 0; t <= 200; t += 20) out.push(at(t, 1));
      for (let t = 220; t <= 400; t += 20) at(t, 0);
      for (let t = 420; t <= 500; t += 20) m.sync(t);
      out.push(at(520, 1), at(540, 1), m.probe(dot).x);
      return out;
    });
  });
});

describe('a bounded weight that keeps state, sought', () => {
  it.each([590, 600, 620])('reads as played after a seek back to %d', (to) => {
    const run = (bounded: boolean) => {
      const r = made(taped, bounded);
      for (let t = 0; t <= 800; t += 20) r.at(t, t < 200 || t >= 600 ? 1 : 0);
      r.dot.near = 0;
      r.ball.r = 0;
      r.m.seek(to);
      const out = [r.m.probe(r.dot).x];
      r.dot.near = 1;
      r.ball.r = 10;
      r.m.rebase();
      for (let t = 1020; t <= 1100; t += 20) {
        r.m.sync(t);
        out.push(r.m.probe(r.dot).x);
      }
      return { out, seen: r.seen };
    };
    expect(run(true)).toEqual(run(false));
  });
});

/** A small repeatable random source. */
const dice = (seed: number) => {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

interface Spot {
  i: number;
  x: number;
}

/** Plays one random program, and gives back every pose read and what the signal was given inside. */
const played = (seed: number, opts: MixOptions, bounded: boolean, laned: boolean) => {
  const roll = dice(seed);
  const m = mix<Spot, Pose>({ x: sum() }, { ...opts, ...(roll() < 0.2 && { maxDt: 50 }) });
  const spots = Array.from({ length: 4 }, (_, i): Spot => ({ i, x: i * 4 }));
  for (const s of spots) {
    m.place(s);
    m.put(s, s.x, 0);
  }
  const ball = { x: 0, y: 0, r: 5 };
  const log: number[][] = [];
  const level = slew<Spot>(() => 1, { riseMs: 900, fallMs: 700, from: 0 });
  const keeps = roll() < 0.7;
  const weight: Signal<Spot> = (s, set) => {
    if (Math.abs(s.x - ball.x) >= ball.r) return 0;
    log.push([s.i, set.timestamp, set.dt]);
    return keeps ? level(s, set) : 0.5;
  };
  m.sync(0);
  if (laned) m.cue({ patch: { ...flat, at: () => ({ x: 3 }) } as Patch<Spot, Pose> });
  const owner = roll() < 0.4 ? m.owns({}) : undefined;
  const h = m.cue({
    patch: flat as unknown as Patch<Spot, Pose>,
    weight,
    start: roll() < 0.3 ? 70 : 0,
    ...(roll() < 0.3 && { stagger: (s: Spot) => s.i * 30 }),
    ...(owner && { owner }),
    ...(bounded && { within: ball }),
  });
  const out: number[] = [];
  const asked = new Set<string>();
  let now = 0;
  for (let f = 0; f < 60; f++) {
    const gap = roll() < 0.1 ? 0 : 5 + Math.floor(roll() * 30);
    now += gap;
    // A bound reads its ball once a frame, so it moves only as the time does.
    if (gap > 0 && roll() < 0.4) ball.x = Math.floor(roll() * 16);
    if (owner && roll() < 0.1) owner.rate = [1, 0, 2, 0.5][Math.floor(roll() * 4)] as number;
    // Sought, a voice that keeps no state has only its last read to count from, wherever that was.
    if (keeps && roll() < 0.05) h.seek(Math.floor(roll() * 200));
    if (opts.history && keeps && roll() < 0.05) {
      m.sync(now);
      m.seek(Math.max(0, m.now - Math.floor(roll() * 200)));
    } else m.sync(now);
    for (const s of spots) {
      if (roll() < 0.2) continue;
      out.push(m.probe(s).x);
      asked.add(`${s.i} ${m.now}`);
      if (roll() < 0.1) {
        s.x = Math.floor(roll() * 16);
        m.put(s, s.x, 0);
        out.push(m.probe(s).x);
      }
    }
  }
  // Lanes ask in an order of their own, and about subjects no probe does.
  const heard = log.filter(([i, at]) => asked.has(`${i} ${at}`)).map((l) => l.join(' '));
  return { out, log: [...new Set(heard)].sort() };
};

describe.each(kinds)('a bounded weight reads as the same one unbounded, %s', (_, opts) => {
  it.each([false, true])('over random programs, beside a voice on lanes: %s', (laned) => {
    const wrong: number[] = [];
    const from = Number(process.env.FROM ?? 1);
    const seeds = Array.from({ length: Number(process.env.SEEDS ?? 300) }, (_, i) => from + i);
    // Each found a fault the first 300 do not.
    for (const seed of new Set([...seeds, 463, 751, 1559, 1814])) {
      const free = played(seed, opts, false, laned);
      const held = played(seed, opts, true, laned);
      const off = played(seed, { ...opts, lanes: false } as MixOptions, false, laned);
      const want = JSON.stringify(off);
      if (JSON.stringify(held) !== want || JSON.stringify(free) !== want) wrong.push(seed);
    }
    expect(wrong.join()).toEqual('');
  });
});
