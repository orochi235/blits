import { watched } from '@msb235/blits';
import { compile } from '@pg/blits/compile';
import { FRAME } from '@pg/blits/frame';
import { Player } from '@pg/blits/player';
import { describe, expect, it } from 'vitest';
import { comp, play, step, subjects, voice } from './helpers';

const c = comp([
  voice({
    id: 'a',
    patch: {
      kind: 'keys',
      period: 1000,
      stops: [
        { at: 0, delta: { turn: 0 } },
        { at: 1, delta: { turn: 90 } },
      ],
      ease: 'linear',
    },
  }),
]);
const player = () => new Player(() => compile(c, subjects, { solos: true }), subjects);
const holdOf = (p: Player) => {
  const entry = watched()
    .entries()
    .find((e) => e.mix === p.built.mix);
  if (!entry) throw new Error('the full mix is not listed');
  return entry.hold();
};

describe('a clock held elsewhere', () => {
  it('is never taken for one, playing alone', () => {
    const p = player();
    for (let f = 1; f <= 120; f++) {
      play(p, f * FRAME);
      expect(p.following).toBe(false);
    }
    expect(p.t).toBeCloseTo(120 * FRAME, 9);
  });

  it('holds the score, the stage and the solos where the hold stops the mix', () => {
    const p = player();
    play(p, 30 * FRAME);
    const hold = holdOf(p);
    step(p);
    const t = p.t;
    const turn = p.columns.turn[0];
    step(p, 20);
    expect(p.following).toBe(true);
    expect(p.t).toBe(t);
    expect(p.columns.turn[0]).toBe(turn);
    const solo = p.built.solos.get('a');
    expect(solo?.now).toBeCloseTo(p.built.mix.now, 6);
    hold.free();
  });

  it('publishes a debugger seek without another playback frame', async () => {
    const p = player();
    p.pick(0);
    play(p, 60 * FRAME);
    const hold = holdOf(p);
    try {
      hold.seek(200);
      await Promise.resolve();
      expect(p.t).toBeCloseTo(200);
      expect(p.columns.turn[0]).toBeCloseTo(18, 3);
      expect(p.getSnapshot().samples.at(-1)?.t).toBeCloseTo(200);
    } finally {
      hold.free();
    }
  });

  it('retains the initial sync when a debugger holds the score before playback starts', () => {
    const p = player();
    const hold = holdOf(p);
    p.sync(16);
    hold.free();
    expect(() => p.rebuild()).not.toThrow();
    expect(p.t).toBe(0);
    p.sync(32);
    expect(p.t).toBe(16);
  });

  it('keeps an advancing sync and bounds a long throttled hold', () => {
    const p = player();
    p.sync(100);
    p.sync(200);
    const hold = holdOf(p);
    p.sync(216);
    for (let now = 500; now < 10_000; now += 300) p.sync(now);
    const { ops } = p as unknown as { ops: { kind: string; at?: number }[] };
    expect(ops).toContainEqual(expect.objectContaining({ kind: 'sync', at: 200 }));
    expect(ops.length).toBeLessThan(8);
    hold.free();
    p.rebuild();
    expect(p.t).toBe(200);
  });

  it('does not cut a replay history for a seek a debugger has deferred', () => {
    const p = player();
    for (const at of [100, 200, 300]) p.sync(at);
    const hold = holdOf(p);
    try {
      const internals = p as unknown as { ops: unknown[] };
      const seen = [...internals.ops];
      expect(p.seek(150)).toBe(true);
      expect(p.t).toBe(300);
      expect(internals.ops).toEqual(seen);
    } finally {
      hold.free();
    }
  });

  it('moves the score where the hold seeks, and plays on from there once freed', () => {
    const p = player();
    play(p, 60 * FRAME);
    const hold = holdOf(p);
    hold.seek(200);
    step(p);
    expect(p.t).toBeCloseTo(200, 6);
    expect(p.columns.turn[0]).toBeCloseTo(18, 3);
    expect(p.built.solos.get('a')?.now).toBeCloseTo(200, 6);
    hold.free();
    step(p);
    step(p);
    expect(p.following).toBe(false);
    expect(p.t).toBeGreaterThan(200);
    expect(p.t).toBeLessThan(260);
  });
});

describe('a replay after a hold', () => {
  /** A player held at half rate, stepped, sought back if `back`, stopped and freed; each frame. */
  const heldRun = (back: boolean) => {
    const p = player();
    p.seekBy = 'replay';
    play(p, 30 * FRAME);
    const hold = holdOf(p);
    const shown: { t: number; turn: number }[] = [];
    const frame = (n: number) => {
      for (let k = 0; k < n; k++) {
        step(p);
        shown.push({ t: p.t, turn: p.columns.turn[0] as number });
      }
    };
    hold.rate = 0.5;
    frame(10);
    hold.step(100);
    frame(5);
    const ahead = shown.length;
    if (back) hold.seek(150);
    frame(5);
    hold.rate = 0;
    frame(5);
    hold.free();
    frame(10);
    return { p, shown, ahead };
  };

  it('rebuilds where playback stood, and plays on from there', () => {
    for (const back of [false, true]) {
      const { p, shown } = heldRun(back);
      const last = shown.at(-1) as { t: number; turn: number };
      p.rebuild();
      expect(p.t).toBe(last.t);
      expect(p.columns.turn[0]).toBe(last.turn);
      step(p);
      expect(p.following).toBe(false);
      expect(p.t).toBeCloseTo(last.t + FRAME, 6);
    }
  });

  it('keeps a ramp under way through the hold, rebuilt playing on as it would have', () => {
    const ramped = () => {
      const p = player();
      p.seekBy = 'replay';
      play(p, 30 * FRAME);
      p.setRate(2, 1000);
      step(p, 5);
      const hold = holdOf(p);
      hold.rate = 0.5;
      step(p, 20);
      hold.free();
      step(p, 5);
      return p;
    };
    const kept = ramped();
    const rebuilt = ramped();
    rebuilt.rebuild();
    expect(rebuilt.t).toBe(kept.t);
    for (let f = 0; f < 60; f++) {
      expect(rebuilt.rate).toBeCloseTo(kept.rate, 9);
      expect(rebuilt.t).toBeCloseTo(kept.t, 6);
      expect(rebuilt.following).toBe(false);
      step(kept);
      step(rebuilt);
    }
    expect(kept.rate).toBe(2);
  });

  it('scrubs back to each held frame as it showed', () => {
    const { p, shown, ahead } = heldRun(true);
    for (const s of shown.slice(0, ahead).reverse()) {
      p.seek(s.t);
      expect(p.t).toBe(s.t);
      expect(p.columns.turn[0]).toBeCloseTo(s.turn, 9);
    }
  });
});

it('publishes a debugger step while playback is paused', async () => {
  const p = player();
  p.sync(100);
  const hold = holdOf(p);
  try {
    hold.step(50);
    await Promise.resolve();
    expect(p.t).toBe(150);
    expect(p.columns.turn[0]).toBeCloseTo(13.5);
  } finally {
    hold.free();
    p.list(false);
  }
});

it.each(['seek', 'replay'] as const)('bounds exact-end laps under %s', (seekBy) => {
  const p = player();
  p.seekBy = seekBy;
  for (let lap = 0; lap < 100; lap++) {
    for (let frame = 0; frame < 5; frame++) p.sync(p.host + 20);
    p.lap(100);
  }
  const { ops } = p as unknown as { ops: unknown[] };
  expect(ops.length).toBeLessThan(12);
  p.rebuild();
  expect(p.t).toBeCloseTo(0);
  expect(p.rate).toBe(1);
  p.list(false);
});

it('bounds repeated debugger landings on the same branch', () => {
  const p = player();
  p.sync(100);
  p.sync(200);
  const hold = holdOf(p);
  for (let i = 0; i < 100; i++) {
    hold.seek(150);
    p.sync(p.host + 10);
    hold.seek(200);
    p.sync(p.host + 10);
  }
  hold.free();
  const { ops } = p as unknown as { ops: unknown[] };
  expect(ops.length).toBeLessThan(12);
  p.rebuild();
  expect(p.t).toBeCloseTo(200);
  p.list(false);
});

it('keeps counted host time while reducing stationary frames across rebases', () => {
  const score = { ...c, announced: [{ name: 'cue', at: 120 }] };
  const p = new Player(() => compile(score, subjects), subjects);
  const cue = () => p.built.mix.marks(0, Infinity).find((m) => m.name === 'cue')?.timestamp;
  p.setRate(0);
  p.sync(40);
  p.rebase();
  p.sync(400);
  p.sync(460);
  for (let i = 0; i < 100; i++) {
    p.rebase();
    p.sync(p.host + 400);
  }
  const { ops } = p as unknown as { ops: unknown[] };
  expect(ops.length).toBeLessThan(8);
  const expected = cue();
  expect(expected).toBeCloseTo(p.host + 20, 0);
  p.rebuild();
  expect(cue()).toBeCloseTo(expected ?? 0, 0);
  expect(p.built.transport.time(p.host)).toBe(0);
  p.setRate(1);
  p.sync(p.host + 20);
  expect(p.t).toBeCloseTo(20);
  p.list(false);
});

it('logs a debugger seek separately from the next advancing sync', () => {
  const p = player();
  p.sync(100);
  p.sync(200);
  const hold = holdOf(p);
  hold.seek(150);
  hold.free();
  p.sync(210);
  p.sync(220);
  const { ops } = p as unknown as { ops: { kind: string; now: number }[] };
  expect(ops).toContainEqual(expect.objectContaining({ kind: 'land', now: 150 }));
  expect(ops.at(-1)).toMatchObject({ kind: 'sync', now: 160 });
  p.list(false);
});

it.each([0, 0.5])('stages levels and placement at the shown time under a %sx hold', (rate) => {
  const score = {
    ...c,
    levels: [{ name: 'k', min: 0, max: 1, value: 0, moves: [{ at: 175, value: 1 }] }],
    place: { code: '(s, t) => [s.col + t / 1000, s.row]' },
  };
  const p = new Player(() => compile(score, subjects), subjects, { levels: score.levels });
  p.sync(100);
  const hold = holdOf(p);
  try {
    hold.rate = rate;
    p.sync(200);
    expect(p.t).toBe(100 + 100 * rate);
    expect(p.levelOf('k')).toBe(0);
    expect(p.places?.[0]).toBeCloseTo(p.t / 1000);
  } finally {
    hold.free();
    p.list(false);
  }
});
