import { createHistory } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import {
  type MixOptions,
  mix,
  type Patch,
  sum,
  type TransportOptions,
  transport,
  type VoiceSpec,
} from '../src/index.js';

interface Pose {
  x: number;
}
const on = (duration = 100): Patch<number, Pose> => ({
  form: 'fn',
  duration,
  writes: ['x'],
  at: () => ({ x: 1 }),
});
type Spec = Partial<VoiceSpec<number, Pose>>;
const made = (opts: MixOptions = {}) => {
  const m = mix<number, Pose>({ x: sum() }, opts);
  const cue = (spec: Spec) => m.cue({ patch: on(), ...spec });
  const at = (h: { id: number }, mark: string) =>
    m.marks(-1e6, 1e6).find((k) => k.voice === h.id && k.mark === mark)?.timestamp;
  return { m, cue, at };
};
const taped = { history: { ms: 1e6, tape: createHistory } };
const kinds: [string, MixOptions][] = [
  ['without history', {}],
  ['with history', taped],
];

/** Rates an owner takes after 400, host time each. */
const turns = [
  [400, 0.25, 0],
  [500, -1, 0],
  [600, 1, 50],
  [700, 0, 0],
  [800, 1, 0],
] as const;

describe.each(kinds)('marks already played, %s', (_, opts) => {
  it('keep their dates as the owner changes rate, turns and stops', () => {
    const { m, cue, at } = made(opts);
    const owner = m.owns({ rate: 2 });
    const x = cue({ patch: on(9000), owner, start: 370, fade: { in: 20 }, marks: { mid: 30 } });
    for (const [t, rate, over] of [
      [0, 2, 0],
      [20, 0.5, 100],
      [60, 3, 30],
      [90, 1, 0],
    ] as const) {
      m.sync(t);
      owner.ramp(rate, over);
    }
    for (const [t, rate, over] of turns) {
      m.sync(t);
      const check = () => {
        expect(at(x, 'start')).toBeCloseTo(286);
        expect(at(x, 'in')).toBeCloseTo(306);
        expect(at(x, 'mid')).toBeCloseTo(316);
      };
      check();
      owner.ramp(rate, over);
      check();
    }
  });

  it('keep their dates under an owner of their owner', () => {
    const { m, cue, at } = made(opts);
    const top = m.owns({ rate: 2 });
    const owner = m.owns({ owner: top, start: 100 });
    const x = cue({ patch: on(9000), owner, start: 100 });
    m.sync(0);
    for (const [t, rate, over] of turns) {
      m.sync(t);
      expect(at(x, 'start')).toBeCloseTo(100);
      expect(at(owner, 'start')).toBeCloseTo(50);
      top.ramp(rate, over);
      expect(at(x, 'start')).toBeCloseTo(100);
      expect(at(owner, 'start')).toBeCloseTo(50);
    }
  });

  it('keep the date they had while the owner had yet to open', () => {
    const { m, cue, at } = made(opts);
    const owner = m.owns({ start: 100 });
    const x = cue({ patch: on(9000), owner, start: -50 });
    m.sync(0);
    expect(at(x, 'start')).toBe(50);
    m.sync(200);
    expect(at(x, 'start')).toBe(50);
    owner.rate = 0.5;
    expect(at(x, 'start')).toBe(50);
  });

  it('keep their dates once the voice has left', () => {
    const { m, cue, at } = made(opts);
    const owner = m.owns({});
    cue({ patch: on(1e5), owner });
    const x = cue({
      owner,
      start: 100,
      name: 'a',
      score: 's',
      fade: { in: 20 },
      marks: { mid: 30 },
    });
    const follow = (mark: string) =>
      cue({
        patch: on(1e5),
        score: 's',
        anchor: { start: { of: { name: 'a', score: 's' }, mark } as never },
      });
    for (const t of [0, 110, 190, 210, 300]) m.sync(t);
    if (opts === taped) expect(x.state).toBe('live');
    else expect(x.state).toBe('done');
    owner.rate = 0.25;
    m.sync(400);
    owner.rate = 3;
    m.sync(500);
    for (const [mark, date] of [
      ['start', 100],
      ['in', 120],
      ['mid', 130],
      ['end', 200],
    ] as const) {
      const f = follow(mark);
      m.sync(500);
      expect(at(f, 'start'), mark).toBeCloseTo(date);
    }
  });

  it('keep their dates once the clocks they played on are trimmed, and once the mix is dropped', () => {
    const clock = transport(opts as TransportOptions);
    const { m, cue, at } = made({ transport: clock });
    const owner = m.owns({});
    const x = cue({ patch: on(1e6), owner, start: 100.5, fade: { in: 20 } });
    for (let i = 0; i < 3000; i++) {
      clock.sync(i * 10);
      owner.rate = 1 + 0.5 * Math.sin(i);
    }
    const [start, fadedIn] = [at(x, 'start') as number, at(x, 'in') as number];
    expect(start).toBeGreaterThan(80);
    expect(start).toBeLessThan(130);
    expect(fadedIn).toBeCloseTo(start + 20);
    for (let i = 3000; i < 6000; i++) {
      clock.sync(i * 10);
      owner.rate = 1 + 0.5 * Math.sin(i);
    }
    expect(at(x, 'start')).toBeCloseTo(start);
    clock.drop(m);
    expect(at(x, 'start')).toBeCloseTo(start);
  });

  it('place a sibling where the owner read them, whatever its rate since', () => {
    for (const [mark, date] of [
      ['start', 100],
      ['in', 120],
      ['end', 200],
    ] as const) {
      const { m, cue, at } = made(opts);
      const owner = m.owns({ rate: 2 });
      cue({ owner, start: 100, name: 'a', fade: { in: 10 } });
      const x = cue({
        patch: on(9000),
        owner,
        anchor: { start: { of: 'a', mark, by: 300 } as never },
      });
      m.sync(0);
      m.sync(120);
      owner.rate = 1;
      m.sync(130);
      owner.rate = 0.5;
      m.sync(140);
      // The owner read 240 at 120, 250 at 130, and reads 255 now.
      expect(at(x, 'start'), mark).toBeCloseTo(140 + (date + 300 - 255) / 0.5);
    }
  });
});

describe('a start on a clock running back', () => {
  it('is where the clock comes down to it, and stays there', () => {
    const { m, cue, at } = made();
    const owner = m.owns({ rate: -1, seek: 1000 });
    const x = cue({ patch: on(9000), owner, start: 100, freeze: 'both' });
    m.sync(0);
    expect(at(x, 'start')).toBeCloseTo(900);
    m.sync(400);
    owner.rate = -2;
    expect(at(x, 'start')).toBeCloseTo(650);
    m.sync(700);
    owner.rate = -0.5;
    expect(at(x, 'start')).toBeCloseTo(650);
    m.sync(720);
    owner.rate = 1;
    expect(at(x, 'start')).toBeCloseTo(650);
  });
});

describe('a mark sent back past', () => {
  it('is dated ahead again by a seek of its owner’s handle', () => {
    for (const opts of [{}, taped]) {
      const { m, cue, at } = made(opts);
      const owner = m.owns({});
      const x = cue({ patch: on(9000), owner, start: 100 });
      m.sync(0);
      m.sync(200);
      owner.seek(150);
      expect(at(x, 'start')).toBeCloseTo(100);
      m.sync(210);
      owner.seek(40);
      expect(at(x, 'start')).toBeCloseTo(270);
      m.sync(300);
      owner.rate = 0.5;
      expect(at(x, 'start')).toBeCloseTo(270);
    }
  });

  it('is dated by a seek that lands on it', () => {
    const { m, cue, at } = made(taped);
    const owner = m.owns({});
    const x = cue({ patch: on(9000), owner, start: 100 });
    m.sync(0);
    m.sync(200);
    owner.seek(100);
    m.sync(250);
    owner.rate = 3;
    expect(at(x, 'start')).toBeCloseTo(200);
  });

  it('is dated ahead again by a seek back up a clock running down', () => {
    const { m, cue, at } = made();
    const owner = m.owns({ rate: -1, seek: 300 });
    const x = cue({ patch: on(9000), owner, start: 100, freeze: 'both' });
    m.sync(0);
    m.sync(250);
    expect(at(x, 'start')).toBeCloseTo(200);
    owner.seek(400);
    expect(at(x, 'start')).toBeCloseTo(550);
  });

  it('reads the same ahead and once a seek forward replays the owner’s rates', () => {
    const { m, cue, at } = made(taped);
    const owner = m.owns({});
    const x = cue({ patch: on(9000), owner, start: 100 });
    for (const t of [0, 50, 150]) m.sync(t);
    owner.rate = 0.25;
    m.sync(300);
    expect(at(x, 'start')).toBeCloseTo(100);
    m.seek(20);
    m.seek(300);
    expect(m.time(at(x, 'start') as number)).toBeCloseTo(100);
  });

  it('is dated ahead again until it plays again', () => {
    const { m, cue, at } = made(taped);
    const owner = m.owns({});
    const x = cue({ patch: on(9000), owner, start: 100 });
    for (const t of [0, 50, 150, 200]) m.sync(t);
    m.seek(50);
    expect(x.state).toBe('pending');
    owner.rate = 0.5;
    expect(m.time(at(x, 'start') as number)).toBeCloseTo(150);
    m.sync(400);
    const played = at(x, 'start') as number;
    expect(m.time(played)).toBeCloseTo(150);
    owner.rate = 3;
    m.sync(500);
    expect(at(x, 'start')).toBeCloseTo(played);
  });
});
