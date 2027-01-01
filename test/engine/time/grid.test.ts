import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { mixerOf } from '../../../src/gpu/engine.js';
import { keys, kit, mix, patch, sum, transport, watched } from '../../../src/index.js';
import type { MixOptions, Watched } from '../../../src/types.js';

type Dot = { id: number };
type Pose = { x: number };
const K = kit<Pose>({ x: sum() });
const dot = { id: 0 };
/** Writes its voice's elapsed time, so a probe shows the time the mix sampled at. */
const clock = patch<Dot, Pose>(1e9, (_p, _s, setting) => ({ x: setting.elapsed }), {
  writes: ['x'],
});

function made(opts: MixOptions<unknown, Dot> = {}) {
  const m = mix<Dot, Pose>(K, { grid: 100, ...opts });
  m.cue({ patch: clock });
  return m;
}

function xAt(m: ReturnType<typeof made>, t: number): number {
  m.sync(t);
  return m.probe(dot).x;
}

describe.each([true, false])('grid (lanes %s)', (lanes) => {
  it('samples at the clock rounded down onto the grid, and keeps the clock exact', () => {
    const m = made({ lanes });
    expect([0, 50, 99, 100, 250].map((t) => xAt(m, t))).toEqual([0, 0, 0, 100, 200]);
    expect(m.now).toBe(250);
    expect(m.grid).toBe(100);
  });

  it('hands setting.timestamp the rounded time', () => {
    const stamps: number[] = [];
    const m = mix<Dot, Pose>(K, { grid: 100, lanes });
    m.cue({
      patch: patch<Dot, Pose>(
        1e9,
        (_p, _s, s) => {
          stamps.push(s.timestamp);
          return { x: 0 };
        },
        { writes: ['x'] },
      ),
    });
    for (const t of [0, 40, 130]) xAt(m, t);
    expect(new Set(stamps)).toEqual(new Set([0, 100]));
  });

  it('steps by the gap between rounded times: none inside a cell, one grid, or several', () => {
    const gaps: number[] = [];
    const m = mix<Dot, Pose>(K, { grid: 100, lanes });
    m.cue({
      patch: patch<Dot, Pose, { n: number }>(1e9, (_p, _s, s) => ({ x: s.state.n }), {
        writes: ['x'],
        state: () => ({ n: 0 }),
        step: (s, dt) => {
          s.n++;
          gaps.push(dt);
        },
      }),
    });
    for (const t of [0, 30, 60, 100, 130, 330]) xAt(m, t);
    expect(gaps.filter((g) => g > 0)).toEqual([100, 200]);
  });

  it('a write sets a new grid counted from the clock, and 0 turns it off', () => {
    const m = made({ lanes });
    expect(xAt(m, 130)).toBe(100);
    m.grid = 0;
    expect(m.grid).toBe(0);
    expect(xAt(m, 145)).toBe(145);
    m.grid = 50;
    expect(xAt(m, 150)).toBe(145);
    expect(xAt(m, 194)).toBe(145);
    expect(xAt(m, 196)).toBe(195);
  });

  it('a cue between boundaries shows from the cell it was cued in', () => {
    const m = mix<Dot, Pose>(K, { grid: 100, lanes });
    m.sync(0);
    m.sync(130);
    m.cue({ patch: clock });
    expect(m.probe(dot).x).toBe(0);
    expect(xAt(m, 160)).toBe(0);
    expect(xAt(m, 210)).toBe(100);
  });

  it('project and trace read the steps the mix shows', () => {
    const m = made({ lanes });
    m.sync(0);
    expect(m.project(150).probe(dot).x).toBe(100);
    const run = m.trace(0, 300).of(dot, 'x');
    expect(run.exact).toBe(true);
    expect(run.at).toEqual([0, 100, 100, 200, 200, 300, 300]);
    expect(run.value).toEqual([0, 0, 100, 100, 200, 200, 300]);
    expect(m.trace(0, 250).of(dot, 'x').at).toEqual([0, 100, 100, 200, 200, 250]);
    // Ahead of the clock too, and across a grid set partway, counted from where it was set.
    expect(m.project(380).probe(dot).x).toBe(300);
    m.sync(130);
    m.grid = 40;
    expect(m.project(185).probe(dot).x).toBe(170);
    // A grid of the trace's own samples the steps on it.
    const sampled = m.trace(130, 200, { grid: 25 }).of(dot, 'x');
    expect(sampled.value.every((v) => v === 130 || v === 170)).toBe(true);
  });

  it('a trace on the grid ends on the value at its end, which a boundary there steps to', () => {
    const jump = keys<Dot, Pose>(1000, [
      { at: 0, delta: { x: 1 } },
      { at: 0.1, delta: { x: 1 } },
      { at: 0.1, delta: { x: 5 } },
    ]);
    for (const [patch, before, after] of [
      [clock, 0, 100],
      [jump, 1, 5],
    ] as const) {
      const m = mix<Dot, Pose>(K, { lanes, grid: 100 });
      m.sync(0);
      m.cue({ patch });
      const read = (to: number) => {
        const { at, value } = m.trace(0, to).of(dot, 'x');
        return at.map((t, i) => [t, value[i]]);
      };
      const start = [0, before];
      const step = [
        [100, before],
        [100, after],
      ];
      expect(read(99.9)).toEqual([start, [99.9, before]]);
      expect(read(100)).toEqual([start, ...step]);
      expect(read(100.1)).toEqual([start, ...step, [100.1, after]]);
      // A clock an ulp short of the boundary has reached it.
      const short = 100 - 1e-13;
      expect(read(short)).toEqual([start, [short, before], [short, after]]);
    }
  });

  it('a trace after a seek back steps on the grids and calls recorded ahead', () => {
    const m = mix<Dot, Pose>(K, { lanes, grid: 100, history: { ms: 10_000, tape } });
    m.cue({ patch: clock });
    m.sync(0);
    m.sync(100);
    m.grid = 50;
    m.sync(220);
    // Inside a cell, so the pose steps there and not at its edge.
    m.cue({ patch: patch<Dot, Pose>(1e9, () => ({ x: 1000 }), { writes: ['x'] }) });
    m.sync(400);
    const x = (t: number) => m.project(t).probe(dot).x;
    const agrees = (to: number, exact: boolean) => {
      const run = m.trace(0, to).of(dot, 'x');
      expect(run.exact).toBe(exact);
      for (let t = 3; t < to; t += 9) {
        const i = run.at.filter((at) => at <= t).length - 1;
        expect(run.value[i]).toBe(x(t));
      }
      return run;
    };
    m.seek(0);
    expect(agrees(300, true).at).toEqual(
      [0, 100, 150, 200, 220, 250, 300].flatMap((t) => (t === 0 ? [t] : [t, t])),
    );
    // One the host holds over the tape's wins, as it does in a projection.
    m.grid = 75;
    agrees(300, true);

    const later = mix<Dot, Pose>(K, { lanes, history: { ms: 10_000, tape } });
    later.cue({ patch: clock });
    later.sync(0);
    later.sync(100);
    later.grid = 50;
    later.sync(200);
    later.grid = 0;
    later.sync(300);
    later.seek(0);
    // On for part of the window, and exact only from where it is on to where it goes off.
    const part = later.trace(0, 300).of(dot, 'x');
    expect(part.exact).toBe(false);
    for (const [t, v] of [
      [60, 60],
      [160, 150],
      [260, 260],
    ] as const)
      expect(part.value[part.at.indexOf(t)]).toBe(v);
    later.seek(100);
    expect(later.trace(110, 190).of(dot, 'x')).toMatchObject({
      at: [110, 150, 150, 190],
      value: [100, 100, 150, 150],
      exact: true,
    });
  });

  it('limits a trace by the grid it reads on, the mix’s or its own', () => {
    const m = made({ lanes });
    m.sync(0);
    const hours = m.trace(0, 7_200_000).of(dot, 'x');
    expect(hours.exact).toBe(true);
    expect(hours.at.length).toBeGreaterThan(72_000);
    m.grid = 0.001;
    expect(m.trace(0, 2000, { grid: 500 }).of(dot, 'x').at).toEqual([0, 500, 1000, 1500, 2000]);
    expect(() => m.trace(0, 2000)).toThrow(RangeError);
  });

  it.each([
    ['a month', 30 * 24 * 3600 * 1000, 0, 1],
    ['a thousandth of a ms', 0.001, 32768, 0.0004],
  ])(
    'steps at the edge next answers and a trace lists, on a grid of %s',
    (_, grid, from, short) => {
      const m = mix<Dot, Pose>(K, { lanes, history: { ms: 1e12, tape } });
      m.cue({
        patch: patch<Dot, Pose>(1e12, (_p, _s, setting) => ({ x: setting.elapsed }), {
          writes: ['x'],
        }),
      });
      m.sync(0);
      m.sync(from);
      m.grid = grid;
      const x = () => m.probe(dot).x;
      const start = x();
      const edge = m.next(from);
      expect(edge).toBeCloseTo(from + grid, 9);
      m.sync(edge - short);
      expect(x()).toBe(start);
      expect(m.next(edge - short)).toBe(edge);
      m.sync(edge);
      expect(x()).toBe(edge);
      expect(m.next(edge)).toBeCloseTo(from + 2 * grid, 9);
      const run = m.trace(from, from + 2.5 * grid).of(dot, 'x');
      expect(run.at).toEqual([from, edge, edge, m.next(edge), m.next(edge), from + 2.5 * grid]);
      m.sync(edge + short);
      m.rate = -1;
      expect(m.next(edge + short)).toBeCloseTo(edge + 2 * short, 9);
      m.sync(edge + 3 * short);
      expect(x()).toBe(start);
    },
  );

  it('counts a thousand cells of a thousandth of a ms late on the clock', () => {
    const m = made({ lanes, grid: undefined });
    m.sync(0);
    m.sync(32768);
    m.grid = 0.001;
    const at = new Set(m.trace(32768, 32769).of(dot, 'x').at);
    expect(at.size).toBeGreaterThanOrEqual(1000);
    expect(at.size).toBeLessThan(1003);
  });

  it('samples a window the grid is on for only part of', () => {
    const m = mix<Dot, Pose>(K, { lanes, history: { ms: 10_000, tape } });
    m.cue({ patch: clock });
    m.sync(0);
    m.sync(100);
    m.grid = 50;
    m.sync(300);
    const run = m.trace(0, 300).of(dot, 'x');
    expect(run.exact).toBe(false);
    expect(run.value[run.at.indexOf(60)]).toBe(60);
    expect(run.value[run.at.indexOf(160)]).toBe(150);
    // The whole of a window after the grid came on is steps, exact once it is not behind the mix.
    expect(m.trace(100, 300).of(dot, 'x').at).toEqual([
      100, 150, 150, 200, 200, 250, 250, 300, 300,
    ]);
    m.seek(100);
    expect(m.trace(100, 300).of(dot, 'x').exact).toBe(true);
  });

  it('a seek back restores the grid in force then, and a seek on sets it again', () => {
    const m = mix<Dot, Pose>(K, { lanes, history: { ms: 10_000, tape } });
    m.cue({ patch: clock });
    m.sync(0);
    m.sync(100);
    m.grid = 50;
    m.sync(200);
    m.sync(310);
    expect(m.probe(dot).x).toBe(300);
    m.seek(60);
    expect(m.grid).toBe(0);
    expect(m.probe(dot).x).toBe(60);
    m.seek(230);
    expect(m.grid).toBe(50);
    expect(m.probe(dot).x).toBe(200);
  });

  it('a grid write after a seek back keeps the tape ahead, as a rate write does', () => {
    const m = mix<Dot, Pose>(K, { lanes, history: { ms: 10_000, tape } });
    m.cue({ patch: clock });
    m.sync(0);
    m.sync(100);
    m.grid = 50;
    m.sync(200);
    m.sync(300);
    m.grid = 100;
    m.sync(410);
    m.seek(160);
    m.grid = 25;
    expect(m.grid).toBe(25);
    // The recorded future stands: a seek lands on the grid recorded there.
    m.seek(230);
    expect(m.grid).toBe(50);
    expect(m.probe(dot).x).toBe(200);
    m.seek(405);
    expect(m.grid).toBe(100);
    expect(m.probe(dot).x).toBe(400);
    m.seek(160);
    expect(m.grid).toBe(50);
    // Played on past the last recorded call, the host's grid becomes the mix's own, and is taped.
    m.grid = 25;
    expect(xAt(m, 460)).toBe(210);
    expect(xAt(m, 580)).toBe(310);
    expect(m.grid).toBe(25);
    m.seek(250);
    expect(m.grid).toBe(50);
    m.seek(330);
    expect(m.grid).toBe(25);
    expect(m.probe(dot).x).toBe(310);
  });

  it('a seek back to inside a cell keeps the clock exact, and plays on from there', () => {
    const m = mix<Dot, Pose>(K, { lanes, grid: 100, history: { ms: 10_000, tape } });
    m.cue({ patch: clock });
    m.sync(0);
    m.sync(300);
    m.seek(250);
    expect(m.now).toBe(250);
    expect(m.probe(dot).x).toBe(200);
    expect(xAt(m, 360)).toBe(300);
    expect(m.now).toBe(310);
  });

  it('a grid set as the clock runs back takes hold before one of its size', () => {
    const m = mix<Dot, Pose>(K, { lanes, history: { ms: 10_000, tape } });
    m.cue({ patch: clock });
    for (const t of [0, 250, 500]) m.sync(t);
    m.rate = -1;
    m.sync(510);
    m.grid = 20;
    m.sync(600);
    expect([m.now, m.grid]).toEqual([400, 0]);
    m.grid = 20;
    expect(m.grid).toBe(20);
    m.rate = 1;
    m.sync(630);
    expect([m.now, m.probe(dot).x]).toEqual([430, 420]);
  });

  it('keeps the cells a held grid counted once it is taped, over a recorded grid of its size', () => {
    const m = mix<Dot, Pose>(K, { lanes, grid: 100, history: { ms: 10_000, tape } });
    m.cue({ patch: clock });
    m.sync(0);
    m.sync(500);
    m.grid = 50;
    m.sync(600);
    m.seek(200);
    m.sync(625);
    expect(m.now).toBe(225);
    m.grid = 50;
    expect(xAt(m, 890)).toBe(475);
    expect(xAt(m, 940)).toBe(525);
    expect(xAt(m, 990)).toBe(575);
    m.seek(520);
    expect(m.probe(dot).x).toBe(500);
  });

  it('plays a recorded grid under a held one of its size, for a seek to land on', () => {
    const m = mix<Dot, Pose>(K, { lanes, grid: 100, history: { ms: 10_000, tape } });
    m.cue({ patch: clock });
    m.sync(0);
    m.sync(500);
    m.grid = 50;
    m.sync(600);
    m.rate = 1.5;
    m.sync(700);
    m.seek(200);
    m.sync(725);
    m.grid = 50;
    expect(xAt(m, 1040)).toBe(525);
    m.seek(560);
    expect(m.grid).toBe(50);
    expect(m.probe(dot).x).toBe(550);
  });
});

describe('grid errors and transports', () => {
  it('refuses a grid that is not 0 or a finite number above 0', () => {
    for (const g of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => mix<Dot, Pose>(K, { grid: g })).toThrow(RangeError);
      expect(() => transport({ grid: g })).toThrow(RangeError);
      const m = mix<Dot, Pose>(K, {});
      expect(() => {
        m.grid = g;
      }).toThrow(RangeError);
    }
  });

  it("a mix on a gridded transport takes the transport's grid, and a different one throws", () => {
    const t = transport({ grid: 100 });
    const a = mix<Dot, Pose>(K, { transport: t });
    expect(a.grid).toBe(100);
    expect(() => mix<Dot, Pose>(K, { transport: t, grid: 50 })).toThrow(/grid/);
    expect(() => mix<Dot, Pose>(K, { transport: t, grid: 0 })).toThrow(/grid/);
    expect(mix<Dot, Pose>(K, { transport: t, grid: 100 }).grid).toBe(100);
    expect(() => {
      a.grid = 50;
    }).toThrow(/grid/);
  });

  it('mixes on an ungridded transport may each have their own grid', () => {
    const t = transport();
    const a = mix<Dot, Pose>(K, { transport: t, grid: 100 });
    const b = mix<Dot, Pose>(K, { transport: t });
    b.grid = 40;
    a.cue({ patch: clock });
    b.cue({ patch: clock });
    t.sync(0);
    t.sync(130);
    expect([a.probe(dot).x, b.probe(dot).x]).toEqual([100, 120]);
    // The transport taking a grid that differs from a mix's own is ambiguous.
    expect(() => {
      t.grid = 50;
    }).toThrow(/grid/);
  });

  it.each(['transport', 'member'] as const)(
    'keeps a recorded %s grid when a held grid at the other level conflicts',
    (level) => {
      const t = transport({ history: { ms: 10_000, tape } });
      const m = mix<Dot, Pose>(K, { transport: t });
      const [recorded, held] = level === 'transport' ? [t, m] : [m, t];
      m.cue({ patch: clock });
      t.sync(0);
      t.sync(500);
      recorded.grid = 40;
      t.sync(600);
      t.seek(200);
      t.sync(625);
      held.grid = 20;
      expect(m.grid).toBe(20);
      t.sync(1000);
      expect(t.grid).toBe(level === 'transport' ? 40 : 0);
      expect(m.grid).toBe(40);
      expect(m.probe(dot).x).toBe(580);
    },
  );

  it('next answers the host time of the next boundary', () => {
    const m = made();
    m.sync(30);
    expect(m.next(30)).toBe(100);
    m.rate = 2;
    m.sync(40);
    // Mix time 50 at host 40, so boundary 100 comes 25 host ms on.
    expect(m.next(40)).toBe(65);
    m.grid = 0;
    expect(m.next(40)).toBe(40);
  });
});

describe('grid under a debugger', () => {
  it("a hold defers the host's grid write to its free, sets its own at once, and reads sampled time", () => {
    const m = made({ history: { ms: 10_000, tape } });
    m.sync(0);
    m.sync(130);
    const e = watched()
      .entries()
      .find((x) => x.mix === (m as unknown)) as Watched<Dot, Pose>;
    expect(e.sampled).toBe(100);
    const h = e.hold();
    m.grid = 50;
    expect(m.grid).toBe(100);
    h.grid = 25;
    expect(m.grid).toBe(25);
    h.free();
    expect(m.grid).toBe(50);
  });

  it("a hold sets one mix's grid, the transport's where it has one, and refuses a mix not on it", () => {
    const t = transport({ history: { ms: 10_000, tape } });
    const [a, b] = [mix<Dot, Pose>(K, { transport: t }), mix<Dot, Pose>(K, { transport: t })];
    t.sync(0);
    t.sync(130);
    const h = (
      watched()
        .entries()
        .find((x) => x.mix === (a as unknown)) as Watched<Dot, Pose>
    ).hold();
    const [heldA] = h.mixes;
    h.setGrid?.(50, a);
    expect([a.grid, b.grid, t.grid]).toEqual([50, 0, 0]);
    h.setGrid?.(0, heldA);
    h.setGrid?.(25);
    expect([a.grid, b.grid, t.grid]).toEqual([25, 25, 25]);
    h.setGrid?.(20, heldA);
    expect([a.grid, b.grid, t.grid]).toEqual([20, 20, 20]);
    expect(() => h.setGrid?.(20, made())).toThrow(/not on the held clock/);
    h.free();
    expect(() => h.setGrid?.(20)).toThrow(/freed/);
  });
});

it('schedules a gridless transport only while its clock moves', () => {
  const t = transport({ grid: 20 });
  const m = mix(kit({ x: sum() }), { transport: t });
  t.sync(0);
  t.grid = 0;
  t.ramp(0, 100);
  expect(m.next(50)).toBe(50);
  expect(t.next(50)).toBe(50);
  expect(m.next(100)).toBe(Infinity);
  expect(t.next(100)).toBe(Infinity);
});

it.each([false, true])('projects a paused frame with its own grid writes (shared %s)', (shared) => {
  const history = { ms: 5000, tape };
  const t = transport({ history });
  const m = made(shared ? { transport: t } : { history });
  const line = m;
  const driver = shared ? t : m;
  const clock = mixerOf(m).transport;
  driver.sync(0);
  driver.sync(130);
  driver.rate = 0;
  driver.sync(140);
  const before = clock.frames.all().at(-1)?.seq ?? -1;
  driver.sync(150);
  line.grid = 25;
  driver.sync(160);
  const after = clock.frames.all().at(-1)?.seq ?? -1;
  expect(m.project({ frame: before }).probe(dot).x).toBe(100);
  expect(m.project({ frame: after }).probe(dot).x).toBe(130);
  driver.seek({ frame: before });
  expect(m.probe(dot).x).toBe(100);
});

it('skips a member grid write masked by a shared grid in either direction', () => {
  const t = transport({ grid: 100, history: { ms: 5000, tape } });
  const m = made({ transport: t });
  t.sync(0);
  t.sync(230);
  m.grid = 100;
  t.sync(240);
  expect(m.next(210)).toBe(300);
  expect(m.trace(210, 310).of(dot, 'x').at).toEqual([210, 300, 300, 310]);
  t.rate = -1;
  expect(m.next(240)).toBe(280);
});

it.each([false, true])('sheds expired paused grid writes (shared %s)', (shared) => {
  const history = { ms: 100, tape };
  const t = transport({ history });
  const m = made(shared ? { transport: t } : { history });
  const driver = shared ? t : m;
  driver.sync(0);
  driver.sync(75);
  m.grid = 50;
  driver.sync(150);
  driver.rate = 0;
  const engine = mixerOf(m);
  const sets = new Map<number, number>();
  for (let host = 151; host < 600; host++) {
    driver.sync(host);
    const grid = host % 2 === 0 ? 16 : 33;
    m.grid = grid;
    sets.set(engine.transport.seq, grid);
  }
  const oldest = engine.transport.pausedFrame()?.seq ?? -1;
  const line = shared ? engine.grids : engine.transport.grids;
  expect((line as unknown as { marks: unknown[] }).marks.length).toBeLessThan(150);
  driver.seek({ frame: oldest });
  expect(m.grid).toBe(sets.get(oldest));
  driver.seek(100);
  expect(m.grid).toBe(50);
});

it.each(['mix', 'transport'])(
  'visits the first eligible cell after writing the %s grid',
  (where) => {
    const t = transport();
    const m = mix<Dot, Pose>(K, { transport: t });
    const owner = where === 'mix' ? m : t;
    owner.grid = 100;
    const h = m.cue({ patch: clock, start: 125 });
    t.sync(0);
    t.sync(130);
    expect(h.state).toBe('pending');
    owner.grid = 50;
    t.sync(140);
    expect(h.state).toBe('live');
  },
);
