import { keys, kit, last, type Mix, mix, patch, sum, transport, wave } from '@msb235/blits';
import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it, vi } from 'vitest';
import type { Target } from '../src/index.js';
import { drive, Tone } from './audio.js';
import { onsets, render, sampleAt } from './render.js';
import { reference } from './scene.js';

interface Level {
  x: number;
}

/** A mix where each subject's `x` climbs 1 a ms from its own start: `a` from 0, `b` from 100. */
function climbing() {
  const m = mix<string, Level>(kit({ x: sum() }));
  const base = (s: string) => (s === 'b' ? 100 : 0);
  m.cue({
    patch: patch<string, Level>(1000, (p, s) => ({ x: base(s) + p * 1000 }), { writes: ['x'] }),
    start: 0,
  });
  return m;
}

/** A target that keeps what was scheduled on it, as a native `AudioParam` would take it. */
function recorder() {
  const ramps: { value: number; time: number }[] = [];
  const holds: number[] = [];
  const calls: string[] = [];
  const target: Target = {
    cancelAndHoldAtTime: (time) => holds.push(time),
    linearRampToValueAtTime: (value, time) => {
      ramps.push({ value, time });
      calls.push(`ramp ${+value.toFixed(9)} @${+(time * 1000).toFixed(6)}`);
    },
    setValueAtTime: (value, time) =>
      calls.push(`set ${+value.toFixed(9)} @${+(time * 1000).toFixed(6)}`),
  };
  return { target, ramps, holds, calls };
}

describe('attach and write', () => {
  it('writes each subject its own values, a point a step from the clock to ahead', () => {
    const m = climbing();
    const d = drive(m, { clock: () => 2, ahead: 20, grid: 10 });
    const a = recorder();
    const b = recorder();
    d.attach('a', { x: a.target });
    d.attach('b', { x: b.target });
    m.sync(0);
    d.write();
    expect(a.holds).toEqual([2]);
    expect(a.calls).toEqual(['set 0 @2000', 'ramp 10 @2010', 'ramp 20 @2020']);
    expect(b.calls).toEqual(['set 100 @2000', 'ramp 110 @2010', 'ramp 120 @2020']);
  });

  it('ends a grid that does not divide ahead on ahead itself', () => {
    const m = climbing();
    const d = drive(m, { clock: () => 0, ahead: 25, grid: 10 });
    const a = recorder();
    d.attach('a', { x: a.target });
    m.sync(0);
    d.write();
    expect(a.calls).toEqual(['set 0 @0', 'ramp 10 @10', 'ramp 20 @20', 'ramp 25 @25']);
  });

  it('writes nothing before the first sync', () => {
    const d = drive(climbing(), { clock: () => 0 });
    const a = recorder();
    d.attach('a', { x: a.target });
    d.write();
    expect(a.holds).toEqual([]);
    expect(a.ramps).toEqual([]);
  });

  it('carries on from where the mix was after a rebase', () => {
    const m = climbing();
    let clock = 0;
    const d = drive(m, { clock: () => clock, ahead: 10, grid: 10 });
    const a = recorder();
    d.attach('a', { x: a.target });
    m.sync(100);
    d.write();
    m.rebase();
    clock = 5;
    m.sync(5100);
    d.write();
    expect(a.calls.slice(2)).toEqual(['set 100 @5000', 'ramp 110 @5010']);
  });

  it('leaves the targets holding when the mix cannot be read ahead', () => {
    const m = climbing();
    const d = drive(m, { clock: () => 0 });
    const a = recorder();
    d.attach('a', { x: a.target });
    m.sync(0);
    vi.spyOn(m, 'project').mockImplementation(() => {
      throw new Error('no reading ahead');
    });
    expect(() => d.write()).toThrow('no reading ahead');
    expect(a.holds).toEqual([0]);
    expect(a.ramps).toEqual([]);
  });

  it('refuses a subject attached twice', () => {
    const d = drive(climbing(), { clock: () => 0 });
    d.attach('a', {});
    expect(() => d.attach('a', {})).toThrow('attached already');
  });

  it.each([
    { ahead: -1 },
    { ahead: Number.NaN },
    { grid: 0 },
    { grid: Number.POSITIVE_INFINITY },
    { late: -1 },
  ])('refuses %o', (opts) => {
    expect(() => drive(climbing(), opts)).toThrow(RangeError);
  });

  it("reads Tone's clock when given none", async () => {
    const a = recorder();
    await Tone.Offline(
      () => {
        const m = climbing();
        const d = drive(m, { ahead: 10, grid: 10 });
        d.attach('a', { x: a.target });
        m.sync(700);
        d.write();
      },
      0.01,
      1,
      48000,
    );
    expect(a.calls).toEqual(['set 700 @0', 'ramp 710 @10']);
  });
});

describe('exact curves', () => {
  it('does not schedule a trace value isolated to one instant', () => {
    const m = mix<string, Level>(kit({ x: sum() }));
    for (const cycles of [1, -1]) {
      m.cue({ patch: wave(100, { shape: 'square', cycles, depth: { x: 1 } }) });
    }
    const d = drive(m, { clock: () => 0, ahead: 75 });
    const a = recorder();
    d.attach('a', { x: a.target });
    m.sync(25);
    d.write();
    expect(a.calls.length).toBeGreaterThan(0);
    expect(a.calls.some((call) => call.includes(' -2 '))).toBe(false);
  });

  it("writes a keys voice's own breakpoints, and a jump as a set", () => {
    const m = mix<string, Level>(kit({ x: sum() }));
    const saw = keys<string, Level>(100, [
      { at: 0, delta: { x: 0 } },
      { at: 0.5, delta: { x: 10 } },
      { at: 1, delta: { x: 20 } },
    ]);
    m.cue({ patch: saw, start: 0, loop: true });
    const d = drive(m, { clock: () => 2, ahead: 150, grid: 5 });
    const a = recorder();
    d.attach('a', { x: a.target });
    m.sync(0);
    d.write();
    expect(a.calls).toEqual([
      'set 0 @2000',
      'ramp 10 @2050',
      'ramp 20 @2100',
      'set 0 @2100',
      'ramp 10 @2150',
    ]);
  });

  it('maps the breakpoints through the mix rate', () => {
    const m = mix<string, Level>(kit({ x: sum() }));
    const rise = keys<string, Level>(100, [
      { at: 0, delta: { x: 0 } },
      { at: 1, delta: { x: 10 } },
    ]);
    m.cue({ patch: rise, start: 0, freeze: 'after' });
    m.rate = 2;
    const d = drive(m, { clock: () => 0, ahead: 100, grid: 5 });
    const a = recorder();
    d.attach('a', { x: a.target });
    m.sync(0);
    d.write();
    // The voice's 100 ms run in 50 on the audio clock, then holds.
    expect(a.calls).toEqual(['set 0 @0', 'ramp 10 @50', 'ramp 10 @100']);
  });

  it('samples on the grid where the shape is not known', () => {
    const m = climbing();
    const d = drive(m, { clock: () => 0, ahead: 10, grid: 5 });
    const a = recorder();
    d.attach('a', { x: a.target });
    m.sync(0);
    d.write();
    expect(a.calls).toEqual(['set 0 @0', 'ramp 5 @5', 'ramp 10 @10']);
  });
});

describe('take', () => {
  it('hands over the tagged voices only, at a time in seconds on the audio clock', () => {
    const m = mix<string, Level>(kit({ x: sum() }));
    const silent = patch<string, Level>(1000, () => ({}), { writes: [] });
    m.cue({ patch: silent, start: 0, hits: [{ at: 50, event: 'kept' }], tags: ['drums'] });
    m.cue({ patch: silent, start: 0, hits: [{ at: 60, event: 'left' }] });
    const played: [unknown, number][] = [];
    drive<string, Level, string>(m, {
      clock: () => 2,
      tag: 'drums',
      take: (item, time) => {
        if ('hit' in item) played.push([item.event, time]);
        return undefined;
      },
    });
    m.sync(0);
    expect(played).toEqual([['kept', 2.05]]);
  });
});

describe('detach and cancel', () => {
  it('holds a detached subject where it had got to', async () => {
    let at = Number.NaN;
    const r = await render({
      each: (f, driver) => {
        if (f < 1000 || !Number.isNaN(at)) return;
        driver.detach('tone');
        at = f;
      },
    });
    const held = r.freq[sampleAt(at + 1)] as number;
    expect(Math.abs(held - (reference([], [])[Math.round(at)]?.freq as number))).toBeLessThan(2);
    expect(r.freq[sampleAt(2500)]).toBe(held);
    expect(r.freq[sampleAt(3900)]).toBe(held);
  });

  it('cancels the notes booked ahead, and holds every subject', async () => {
    let at = Number.NaN;
    const r = await render({
      each: (f, driver) => {
        if (f < 1700 || !Number.isNaN(at)) return;
        driver.cancel();
        at = f;
      },
    });
    // Notes fall every 250 ms, so one at 1750 was booked, 150 ms ahead, when the driver stopped.
    expect(Math.max(...onsets(r.notes))).toBe(1500);
    expect(r.freq[sampleAt(3900)]).toBe(r.freq[sampleAt(at + 1)]);
  });
});

describe('scrubbing', () => {
  it('writes through a call the tape holds after a seek back', () => {
    const m = mix<string, Level>(kit({ x: sum() }), { history: { ms: 10_000, tape } });
    const step = patch<string, Level>(0, () => ({ x: 50 }), { writes: ['x'] });
    m.sync(0);
    m.sync(100);
    m.cue({ patch: step });
    m.sync(200);
    m.seek(90);
    const a = recorder();
    const d = drive(m, { clock: () => 0, ahead: 20, grid: 10 });
    d.attach('a', { x: a.target });
    // The host's clock runs on from the seek: 5 ms later the mix reads 95.
    m.sync(205);
    d.write();
    // The cue was made at 100, which the second point reaches.
    expect(a.ramps.map((r) => r.value)).toEqual([50, 50]);
  });
});

it('waits for a clock mapping and starts at the current audio time after a delayed write', () => {
  const m = climbing();
  m.sync(0);
  let clock = 2;
  const d = drive(m, { clock: () => clock, ahead: 80 });
  const a = recorder();
  d.attach('a', { x: a.target });
  d.write();
  expect(a.holds).toEqual([]);
  m.sync(10);
  clock = 2.03;
  d.write();
  expect(a.holds).toEqual([2.03]);
  expect(a.calls[0]).toBe('set 40 @2030');
});

it('preserves the forward part of a rate reversal', () => {
  const m = mix<string, Level>(kit({ x: sum() }), { history: { ms: 2000, tape } });
  m.cue({
    patch: keys<string, Level>(1000, [
      { at: 0, delta: { x: 0 } },
      { at: 1, delta: { x: 1000 } },
    ]),
  });
  const d = drive(m, { clock: () => 0, ahead: 150 });
  const a = recorder();
  d.attach('a', { x: a.target });
  m.sync(0);
  m.ramp(-1, 100);
  d.write();
  expect(a.ramps.at(-1)?.value).toBeCloseTo(25);
  expect(a.ramps.at(-1)?.time).toBeCloseTo(0.05, 4);
});

it('holds missing numeric values and steps when a channel resumes', () => {
  const m = mix<string, { x?: number }>(kit<{ x?: number }>({ x: last<number>() }));
  m.cue({ patch: patch(30, () => ({ x: 100 }), { writes: ['x'] }) });
  m.cue({ patch: patch(30, () => ({ x: 200 }), { writes: ['x'] }), start: 70 });
  const d = drive(m, { clock: () => 0, ahead: 90, grid: 5 });
  const a = recorder();
  d.attach('a', { x: a.target });
  m.sync(0);
  d.write();
  expect(a.calls).toContain('set 200 @70');
  expect(a.ramps.find((r) => r.value === 200)?.time).toBeGreaterThan(0.07);
});

it('ignores undefined optional targets and releases later subjects after a hold error', () => {
  const m = mix<string, { x: number; y: number }>(kit({ x: sum(), y: sum() }));
  const a = recorder();
  const b = recorder();
  const d = drive(m, { clock: () => 0 });
  d.attach('a', { x: a.target, y: undefined });
  m.sync(0);
  expect(() => d.write()).not.toThrow();
  a.target.cancelAndHoldAtTime = () => {
    throw new Error('hold failed');
  };
  d.attach('b', { x: b.target });
  expect(() => d.cancel()).toThrow('hold failed');
  expect(b.holds).toEqual([0]);
  expect(() => d.cancel()).not.toThrow();
});

it.each([
  // The clock at audio `t`, and its time `t` audio ms along, for a rate ramped over 100 ms.
  ['1 to 0', 1, 0, (t: number) => (t < 100 ? t - (t * t) / 200 : 50)],
  ['0 to 1', 0, 1, (t: number) => (t < 100 ? (t * t) / 200 : t - 50)],
])('samples a custom patch at the audio grid through a rate ramp from %s', (_, first, last, at) => {
  const m = mix<string, Level>(kit({ x: sum() }));
  const curve = (t: number) => Math.sin(t / 10);
  m.cue({ patch: patch(1000, (p) => ({ x: curve(p * 1000) }), { writes: ['x'] }), start: 0 });
  const d = drive(m, { clock: () => 0 });
  const a = recorder();
  d.attach('a', { x: a.target });
  m.rate = first;
  m.sync(0);
  m.ramp(last, 100);
  const reads = vi.spyOn(m, 'project');
  d.write();
  // 150 ms at a 5 ms grid is 30 steps.
  expect(reads.mock.calls.length).toBeLessThan(80);
  let worst = 0;
  a.ramps.forEach(({ value, time }) => {
    worst = Math.max(worst, Math.abs(value - curve(at(time * 1000))));
  });
  expect(worst).toBeLessThan(0.04);
  expect(a.ramps.length).toBeGreaterThan(20);
});

it('refuses multiple attachments to one audio target until it is released', () => {
  const m = climbing();
  const d = drive(m, { clock: () => 0 });
  const other = drive(m, { clock: () => 0 });
  const { target } = recorder();
  d.attach('a', { x: target });
  expect(() => d.attach('b', { x: target })).toThrow(/target is attached/);
  expect(() => other.attach('b', { x: target })).toThrow(/target is attached/);
  d.detach('a');
  expect(() => other.attach('b', { x: target })).not.toThrow();
});

it('samples oscillations that pass zero at the quarter points', () => {
  const m = mix<string, Level>(kit({ x: sum() }));
  const d = drive(m, { clock: () => 0, ahead: 40 });
  const a = recorder();
  d.attach('a', { x: a.target });
  m.cue({ patch: wave<string, Level>(40, { depth: { x: 1 }, cycles: 4 }), start: 0 });
  m.sync(0);
  d.write();
  expect(Math.max(...a.ramps.map((r) => r.value))).toBeGreaterThan(0.999);
  expect(Math.min(...a.ramps.map((r) => r.value))).toBeLessThan(-0.999);
  expect(a.ramps.length).toBeLessThan(2000);
});

it.each([true, false])('sizes a decibel sine from its excursion with convert=%s', (convert) => {
  const m = mix<string, Level>(kit({ x: sum() }));
  const d = drive(m, { clock: () => 0, ahead: 100 });
  const a = recorder();
  const target = { ...a.target, units: 'decibels', convert };
  d.attach('a', { x: target });
  m.cue({ patch: wave<string, Level>(100, { depth: { x: 12 } }), start: 0 });
  m.sync(0);
  d.write();
  expect(Math.max(...a.ramps.map((r) => r.value))).toBeGreaterThan(11.9);
  expect(Math.min(...a.ramps.map((r) => r.value))).toBeLessThan(-11.9);
  expect(a.ramps.length).toBeLessThan(1000);
});

it.each([
  ['at a steady rate', backward, 490],
  // 10 ms into a turn from -1 to 1 over 40 ms, the clock has gone back 7.5.
  ['on its way to turning forward', turning, 492.5],
] as const)(
  'writes the pose of its own time when it comes after a sync running back %s',
  (_, back, x) => {
    const m = mix<string, Level>(kit({ x: sum() }), { history: { ms: 2000, tape } });
    m.cue({ patch: patch(1000, (p) => ({ x: p * 1000 }), { writes: ['x'] }), start: 0 });
    m.sync(0);
    m.sync(500);
    back(m);
    let clock = 0;
    const d = drive(m, { clock: () => clock });
    const a = recorder();
    d.attach('a', { x: a.target });
    m.sync(500);
    clock = 0.01;
    d.write();
    expect(a.calls).toEqual([`set ${x} @10`]);
  },
);

function backward(m: Mix<string, Level>) {
  m.rate = -1;
}

function turning(m: Mix<string, Level>) {
  m.rate = -1;
  m.ramp(1, 40);
}

describe('a mix on a grid of its own', () => {
  const CELL = 1000 / 12;
  const sweep = keys<string, Level>(1000, [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 1000 } },
  ]);
  /** What one write from 0 sends a target, over 200 ms. */
  const written = (
    m: Mix<string, Level>,
    act?: () => void,
    clock: { sync(now: number): void } = m,
  ) => {
    m.cue({ patch: sweep, start: 0 });
    const d = drive(m, { clock: () => 0, ahead: 200 });
    const a = recorder();
    d.attach('a', { x: a.target });
    clock.sync(0);
    act?.();
    d.write();
    return a.calls;
  };
  const near = (n: number) => +n.toFixed(6);

  it.each(['the mix', 'its transport'])(
    'holds each cell and steps at its boundary, the grid on %s',
    (on) => {
      const shared = on === 'the mix' ? undefined : transport({ grid: CELL });
      const m = mix<string, Level>(
        kit({ x: sum() }),
        shared === undefined ? { grid: CELL } : { transport: shared, name: 'gridded' },
      );
      const cells = [near(CELL), near(2 * CELL)];
      const calls = written(m, undefined, shared).map((c) =>
        c.replace(/[\d.]+/g, (n) => `${near(+n)}`),
      );
      expect(calls).toEqual([
        'set 0 @0',
        `ramp 0 @${cells[0]}`,
        `set ${cells[0]} @${cells[0]}`,
        `ramp ${cells[0]} @${cells[1]}`,
        `set ${cells[1]} @${cells[1]}`,
        `ramp ${cells[1]} @200`,
      ]);
    },
  );

  it('steps where a rate ramp brings each boundary', () => {
    const m = mix<string, Level>(kit({ x: sum() }), { grid: CELL });
    const calls = written(m, () => m.ramp(0.5, 200));
    const sets = calls.filter((c) => c.startsWith('set')).slice(1);
    expect(sets).toEqual([`set ${+CELL.toFixed(9)} @${+m.when(CELL).toFixed(6)}`]);
    expect(calls).toHaveLength(4);
  });

  it("samples at the driver's spacing where the grid is on for part of the window", () => {
    const m = mix<string, Level>(kit({ x: sum() }), { history: { ms: 1000, tape } });
    m.cue({ patch: sweep, start: 0 });
    m.sync(0);
    m.grid = 20;
    m.sync(100);
    m.grid = 0;
    m.sync(200);
    m.seek(50);
    const d = drive(m, { clock: () => 0, ahead: 100, grid: 1 });
    const a = recorder();
    d.attach('a', { x: a.target });
    m.sync(200);
    expect(m.grid).toBe(20);
    d.write();
    expect(a.calls.length).toBeGreaterThan(90);
  });
});

it.each([
  ['the default grid', undefined, 0.3, 0.45],
  ['a finer one', 0.5, 0.335, 0.375],
])('keeps a bump an easing makes between its probes, at %s', (_, grid, lo, hi) => {
  const ease = (p: number) =>
    p > lo && p < hi ? p + 0.01 * Math.sin((Math.PI * (p - lo)) / (hi - lo)) ** 2 : p;
  const m = mix<string, Level>(kit({ x: sum() }));
  const curve = keys<string, Level>(40, [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 1 }, ease },
  ]);
  m.cue({ patch: curve, start: 0, freeze: 'after' });
  const d = drive(m, { clock: () => 0, ahead: 40, grid });
  const a = recorder();
  d.attach('a', { x: a.target });
  m.sync(0);
  d.write();
  const worst = Math.max(...a.ramps.map(({ value, time }) => value - time / 0.04));
  expect(worst).toBeCloseTo(0.01, 3);
});
