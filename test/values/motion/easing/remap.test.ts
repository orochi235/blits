import { createHistory as tape } from '@weasel-js/history';
import { describe, expect, it } from 'vitest';
import { mix } from '../../../../src/engine/mix/mixer.js';
import type { Easing, LinearPoint, Mix, MixOptions } from '../../../../src/types.js';
import { curve } from '../../../../src/values/motion/easing/easing.js';
import {
  childSpeed,
  childStands,
  childTime,
  ownTime,
  remapFor,
  remapLength,
  sourceAt,
} from '../../../../src/values/motion/easing/remap.js';
import { tween } from '../../../../src/values/motion/motion.js';
import { keys, patch } from '../../../../src/values/motion/patch.js';
import { a, clock, K, type Part, type Pose, x } from '../../../owner-fixtures.js';

/** x runs from 0 to 1000 over a 1000 ms pass, so a pose shows the time its patch is read at. */
const line = keys<Part, Pose>(1000, [
  { at: 0, delta: { x: 0 } },
  { at: 1, delta: { x: 1000 } },
]);
/** The same as a function of its phase. */
const fnLine = patch<Part, Pose>(1000, (u) => ({ x: u * 1000 }), { writes: ['x'] });

const HISTORY: MixOptions = { history: { ms: 1e9, every: 50, tape } };

const made = (opts: MixOptions = {}): Mix<Part, Pose> => {
  const m = mix<Part, Pose>(K, opts);
  m.sync(0);
  return m;
};

describe('a voice remap', () => {
  for (const [name, p] of [
    ['keys', line],
    ['fn', fnLine],
  ] as const) {
    it(`plays a window of its ${name} patch, then leaves`, () => {
      const m = made();
      const h = m.cue({ patch: p, start: 0, remap: { window: [200, 600] } });
      expect(x(m, 0)).toBe(200);
      expect(x(m, 100)).toBe(300);
      expect(x(m, 399)).toBeCloseTo(599);
      x(m, 401);
      expect(h.state).toBe('done');
    });

    it(`plays a ${name} window backward, at its own length`, () => {
      const m = made();
      m.cue({ patch: p, start: 0, remap: { window: [800, 400], length: 200 } });
      expect(x(m, 0)).toBe(800);
      expect(x(m, 100)).toBe(600);
      expect(x(m, 150)).toBe(500);
    });

    it(`loops a ${name} window, freezing after on its end`, () => {
      const m = made();
      m.cue({ patch: p, start: 0, loop: 2, freeze: 'after', remap: { window: [100, 300] } });
      expect(x(m, 50)).toBe(150);
      expect(x(m, 250)).toBe(150);
      expect(x(m, 1000)).toBe(300);
    });
  }

  it('scrubs along a curve that turns back, and holds a window of one time', () => {
    const m = made();
    m.cue({ patch: line, start: 0, remap: { curve: { linear: [0, 1, 0] }, length: 400 } });
    expect(x(m, 100)).toBe(500);
    expect(x(m, 200)).toBe(1000);
    expect(x(m, 300)).toBe(500);
    const n = made();
    n.cue({ patch: line, start: 0, loop: true, remap: { window: [250, 250], length: 100 } });
    expect(x(n, 30)).toBe(250);
    expect(x(n, 5000)).toBe(250);
    for (const length of [undefined, 0]) {
      const h = made();
      h.cue({
        patch: line,
        start: 0,
        remap: { window: [250, 250], ...(length === 0 && { length }) },
      });
      expect(x(h, 5000)).toBe(250);
    }
  });

  it('runs at its rate through the window, and its pass length sets its passes', () => {
    const m = made();
    const h = m.cue({ patch: line, start: 0, rate: 2, remap: { window: [0, 500] } });
    expect(x(m, 100)).toBe(200);
    x(m, 251);
    expect(h.state).toBe('done');
    expect(remapLength({ window: [0, 500] }, 1000)).toBe(500);
    expect(remapLength({ curve: 'ease-in' }, 1000)).toBe(1000);
  });

  it('hands a patch the source time as elapsed, and its own pass', () => {
    const seen: [number, number][] = [];
    const spy = patch<Part, Pose>(
      100,
      (_u, _s, setting) => {
        seen.push([setting.elapsed, setting.pass]);
        return { x: 0 };
      },
      { writes: ['x'] },
    );
    const m = made();
    m.cue({ patch: spy, start: 0, loop: true, remap: { window: [40, 60] } });
    x(m, 10);
    x(m, 30);
    expect(seen.at(-2)).toEqual([50, 0]);
    expect(seen.at(-1)).toEqual([50, 1]);
  });

  it('reads as sourceAt says, through every curve', () => {
    const remap = { window: [100, 900] as const, curve: 'ease-in-out' as const, length: 300 };
    const m = made();
    m.cue({ patch: line, start: 0, loop: true, remap });
    for (const t of [0, 40, 150, 299, 310, 777])
      expect(x(m, t)).toBeCloseTo(sourceAt(remap, t, 1000, true), 9);
    const ease = curve('ease-in-out');
    expect(sourceAt(remap, 150, 1000)).toBeCloseTo(100 + ease(0.5) * 800, 9);
  });

  it('reads as sourceAt says before the start: frozen there, or in the pass before of an endless loop', () => {
    const remaps = [
      { window: [200, 600] },
      { window: [600, 200], curve: { linear: [0.25, 1] } },
    ] as const;
    for (const remap of remaps) {
      for (const loop of [false, 2] as const) {
        const m = made();
        m.cue({ patch: line, start: 1000, loop, freeze: 'before', remap });
        expect(sourceAt(remap, -100, 1000, loop)).toBe(x(m, 900));
        expect(x(m, 900)).toBe(remap.window[0] === 200 ? 200 : 500);
      }
      const m = made();
      m.cue({ patch: line, start: 0, loop: true, rate: -1, remap });
      expect(sourceAt(remap, -100, 1000, true)).toBeCloseTo(x(m, 100), 9);
    }
  });

  it('agrees with play on a seek back and a read ahead', () => {
    const remap = { window: [700, 100] as const, curve: 'ease-in' as const, length: 400 };
    const played: number[] = [];
    const m = made(HISTORY);
    m.cue({ patch: line, start: 0, loop: 2, remap });
    for (let t = 0; t <= 900; t += 50) played.push(x(m, t));
    const n = made(HISTORY);
    n.cue({ patch: line, start: 0, loop: 2, remap });
    for (let t = 0; t <= 900; t += 50) {
      expect(n.project(t).probe(a).x, `read ahead to ${t}`).toBeCloseTo(
        played[t / 50] as number,
        9,
      );
      x(n, t);
    }
    for (const t of [600, 150, 850, 0]) {
      m.seek(t);
      expect(m.probe(a).x, `seek to ${t}`).toBeCloseTo(played[t / 50] as number, 9);
    }
  });

  it('agrees with play after a handle seek', () => {
    const m = made();
    const h = m.cue({ patch: line, start: 0, remap: { window: [0, 400], length: 800 } });
    x(m, 100);
    h.seek(600);
    expect(x(m, 100)).toBe(300);
    expect(x(m, 200)).toBe(350);
  });

  it('refuses a motion, and a patch with no duration and no window', () => {
    const m = made();
    expect(() =>
      m.cue({
        patch: tween<Part, Pose>('x', { from: 0, to: 1, ms: 100 }),
        remap: { window: [0, 50] },
      }),
    ).toThrow(/a motion runs by its own laws/);
    expect(() => m.cue({ patch: clock, remap: { curve: 'ease-in' } })).toThrow(/needs a window/);
    expect(() => m.cue({ patch: line, remap: { window: [0, Number.NaN] } })).toThrow(/finite/);
  });

  it('runs off lanes and off the GPU, on the general path', () => {
    const m = made({ lanes: true });
    const h = m.cue({ patch: line, start: 0, remap: { window: [0, 500] } });
    x(m, 100);
    x(m, 200);
    expect(m.describe().voices.find((v) => v.id === h.id)?.lane).toEqual({
      on: false,
      why: 'remap',
    });
  });
});

describe('an owner remap', () => {
  it('runs its children on the remapped clock, their starts counted on it', () => {
    const m = made();
    const o = m.owns({ start: 0, remap: { window: [1000, 1400], length: 200 } });
    m.cue({ patch: clock, owner: o, start: 1100 });
    expect(x(m, 25)).toBe(0);
    expect(x(m, 100)).toBe(100);
    expect(x(m, 150)).toBe(200);
    // Past the window, on at its average speed.
    expect(x(m, 300)).toBe(500);
  });

  it('places a child’s marks where the remapped clock reaches them', () => {
    const m = made();
    const o = m.owns({ start: 100, remap: { window: [0, 400], curve: 'ease-in', length: 400 } });
    const c = m.cue({ patch: line, owner: o, start: 200, remap: { window: [0, 100] } });
    const ease = curve('ease-in');
    const inv = (s: number) => {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (ease(mid) * 400 < s) lo = mid;
        else hi = mid;
      }
      return 100 + hi * 400;
    };
    const marks = m.marks(0, 10_000).filter((k) => k.voice === c.id);
    expect(marks.find((k) => k.mark === 'start')?.timestamp).toBeCloseTo(inv(200), 6);
    expect(marks.find((k) => k.mark === 'end')?.timestamp).toBeCloseTo(inv(300), 6);
  });

  it('holds its children while its curve stands still', () => {
    const m = made();
    const o = m.owns({
      start: 0,
      remap: { window: [0, 200], curve: { linear: [0, [0.5, 0.25], [0.5, 0.75], 1] }, length: 400 },
    });
    m.cue({ patch: clock, owner: o, start: 0 });
    expect(x(m, 100)).toBe(100);
    expect(x(m, 200)).toBe(100);
    expect(x(m, 300)).toBe(100);
    expect(x(m, 400)).toBe(200);
  });

  it('agrees with play on a seek back and a read ahead', () => {
    const run = (m: Mix<Part, Pose>) => {
      const o = m.owns({ start: 0, remap: { window: [50, 650], curve: 'ease-out', length: 500 } });
      m.cue({ patch: line, owner: o, start: 100, remap: { window: [0, 300] } });
      m.cue({ patch: clock, owner: o, start: 300 });
    };
    const m = made(HISTORY);
    run(m);
    const played: number[] = [];
    for (let t = 0; t <= 700; t += 50) played.push(x(m, t));
    const n = made(HISTORY);
    run(n);
    for (let t = 0; t <= 700; t += 50) {
      expect(n.project(t).probe(a).x, `read ahead to ${t}`).toBeCloseTo(
        played[t / 50] as number,
        9,
      );
      x(n, t);
    }
    for (const t of [450, 100, 650, 0, 300]) {
      m.seek(t);
      expect(m.probe(a).x, `seek to ${t}`).toBeCloseTo(played[t / 50] as number, 9);
    }
  });

  it('refuses one that turns its children back, and spans and arcs', () => {
    const m = made();
    expect(() => m.owns({ remap: { window: [400, 0] } })).toThrow(/runs its children forward/);
    expect(() => m.owns({ remap: { window: [0, 400], curve: { linear: [0, 1, 0] } } })).toThrow(
      /runs its children forward/,
    );
    // @ts-expect-error an owner remap needs an explicit window
    expect(() => m.owns({ remap: { curve: 'ease-in' } })).toThrow(/needs a window/);
    // @ts-expect-error spans do not support a remap
    expect(() => m.span({ duration: 100, remap: { window: [0, 100] } })).toThrow(/takes no remap/);
    expect(() => m.arc({ enter: { patch: line }, remap: { window: [0, 100] } } as never)).toThrow(
      /takes no remap/,
    );
  });
});

it('rejects nonmonotone owner easing data even between evenly spaced samples', () => {
  const m = made();
  expect(() =>
    m.owns({
      remap: { window: [0, 1000], curve: { linear: [0, [0.5008, 0.5004], [0.5005, 0.5008], 1] } },
    }),
  ).toThrow(/never turns back/);
  expect(() =>
    m.owns({ remap: { window: [0, 1000], curve: { bezier: [0.25, -0.0001, 0.75, 1] } } }),
  ).toThrow(/never turns back/);
  // Reversed controls can still make a nondecreasing cubic.
  expect(() =>
    m.owns({ remap: { window: [0, 1000], curve: { bezier: [0.25, 1, 0.75, 0] } } }),
  ).not.toThrow();
});

it('judges an owner’s linear easing by what it reads over the pass', () => {
  const owned = (linear: LinearPoint[]) => () =>
    remapFor({ window: [0, 1000], curve: { linear } }, 0, true);
  const past: LinearPoint[] = [
    [1, -0.5],
    [0, 0],
    [1, 1],
  ];
  expect(owned(past)).not.toThrow();
  expect(owned([...past, [0, 2]])).not.toThrow();
  // The middle stop of three at one input never shows.
  expect(owned([0, [0.25, 0.5], [0.1, 0.5], [0.75, 0.5], 1])).not.toThrow();
  expect(owned([0, [0.75, 0.5], [0.9, 0.5], [0.25, 0.5], 1])).toThrow(/never turns back/);
  // Above its end inside the pass, on the way to a stop past it.
  expect(
    owned([
      [0, 0],
      [1.5, 0.75],
      [0.5, 1.25],
    ]),
  ).toThrow(/never turns back/);
});

it('places the final owner time at the first point of an ending plateau', () => {
  const remap = remapFor({ window: [0, 1000], curve: { linear: [0, [1, 0.5], 1] } }, 0, true);
  expect(ownTime(remap, 1000)).toBe(500);
  expect(ownTime(remap, 1100)).toBe(1100);
  const m = made();
  const o = m.owns({ start: 0, remap: { window: [0, 1000], curve: { linear: [0, [1, 0.5], 1] } } });
  const child = m.cue({ patch: line, start: 1000, owner: o });
  expect(
    m.marks(0, 2000).find((mark) => mark.voice === child.id && mark.mark === 'start')?.timestamp,
  ).toBe(500);
});

it('finds both edges of a plateau from the time its children read there', () => {
  const curves = [
    { steps: 10 },
    { steps: 7, jump: 'none' },
    { linear: [0, [0.1, 0.1, 0.2], [0.3, 0.4, 0.6], 1] },
  ] as const;
  const windows = [
    [100, 101],
    [0.1, 0.7],
    [-33.3, 1e6 / 7],
  ] as const;
  for (const c of curves)
    for (const window of windows) {
      const r = remapFor({ window, length: 1000, curve: c as Easing }, 0, true);
      const edges =
        'steps' in c ? Array.from({ length: c.steps }, (_, k) => k / c.steps) : [0.1, 0.4];
      for (const from of edges) {
        const to = 'steps' in c ? from + 1 / c.steps : from + (from === 0.1 ? 0.1 : 0.2);
        const what = `${JSON.stringify(c)} over ${window} from ${from}`;
        const s = childTime(r, ((from + to) / 2) * 1000);
        expect(ownTime(r, s, true), what).toBeCloseTo(to * 1000, 6);
        expect(ownTime(r, s), what).toBeCloseTo(from * 1000, 6);
      }
    }
});

it('takes an owner to the first time that reads each step, and running back to the last before it', () => {
  // The double beside `t`, above it or below.
  const beside = (t: number, way: number) => {
    const bits = new BigInt64Array(1);
    const at = new Float64Array(bits.buffer);
    at[0] = t;
    bits[0] = (bits[0] as bigint) + BigInt(way);
    return at[0] as number;
  };
  let wrong = 0;
  for (const steps of [1, 2, 3, 7, 10, 49, 300])
    for (const length of [100, 1000, 333.3, 7])
      for (const window of [
        [0, 100],
        [0.1, 0.7],
        [-33.3, 1e6 / 7],
      ] as const) {
        const r = remapFor({ window, length, curve: { steps } }, 0, true);
        const line = remapFor({ window, length }, 0, true);
        for (let k = 1; k <= steps; k++) {
          const s = childTime(r, ((k + 0.5) / steps) * length);
          const before = childTime(r, ((k - 0.5) / steps) * length);
          const on = ownTime(r, k === steps ? r.to : s);
          if (
            childTime(r, on) < (k === steps ? r.to : s) ||
            childTime(r, beside(on, -1)) !== before
          )
            wrong++;
          const back = ownTime(r, before, true);
          if (childTime(r, back) !== before || childTime(r, beside(back, 1)) <= before) wrong++;
          if (k === steps) continue;
          if (childTime(line, ownTime(line, s)) < s) wrong++;
          if (childTime(line, ownTime(line, s, true)) > s) wrong++;
        }
      }
  expect(wrong).toBe(0);
});

it('gives a stepped owner no child speed at or beside a jump', () => {
  const r = remapFor({ window: [0, 1000], curve: { steps: 2 } }, 1000, false);
  for (const t of [499.95, 500, 500.05]) expect(childSpeed(r, t)).toBe(0);
});

it('gives an owner’s child speed by the side its clock runs on to, beside a corner and at its ends', () => {
  const plateau = remapFor(
    { window: [0, 1000], curve: { linear: [[0, 0, 0.5], 1] } as Easing },
    0,
    true,
  );
  expect([0, 499.95, 500, 1000].map((t) => childSpeed(plateau, t))).toEqual([0, 0, 2, 1]);
  expect([0, 500, 500.05, 1000].map((t) => childSpeed(plateau, t, true))).toEqual([1, 0, 2, 2]);
  const stepped = remapFor({ window: [0, 1000], curve: { steps: 2 } }, 0, true);
  expect([-1, 0, 1000, 1001].map((t) => childSpeed(stepped, t))).toEqual([1, 0, 1, 1]);
  expect([-1, 0, 1000, 1001].map((t) => childSpeed(stepped, t, true))).toEqual([1, 1, 0, 1]);
});

it('tells an owner standing still by the side its clock runs on to, under a function curve as under points', () => {
  const corner = [(u: number) => Math.max(0, 2 * u - 1), { linear: [0, [0, 0.5], 1] }] as Easing[];
  for (const c of corner) {
    const r = remapFor({ window: [0, 1000], curve: c }, 0, true);
    expect([499, 500, 501].map((t) => childStands(r, t, false))).toEqual([true, false, false]);
    expect([499, 500, 501].map((t) => childStands(r, t, true))).toEqual([true, true, false]);
  }
});

it('never turns an owner’s children’s clock back where its curve ends a rounding off 0 or 1', () => {
  const day = 86_400_000;
  const over = remapFor({ window: [0, day], curve: (u) => u * 1.0000000005 }, 0, true);
  const under = remapFor({ window: [0, day], curve: (u) => u + (1 - u) * -5e-10 }, 0, true);
  for (const r of [over, under])
    for (const edge of [0, day]) {
      let last = Number.NEGATIVE_INFINITY;
      for (let d = -0.1; d <= 0.1; d += 0.005) {
        const at = childTime(r, edge + d);
        expect(at, `${edge + d}`).toBeGreaterThanOrEqual(last);
        last = at;
      }
    }
  // A child starting just past the window is met only past the pass, and one just before it only before.
  for (const backs of [false, true]) {
    expect(ownTime(over, day + 0.02, backs)).toBeCloseTo(day + 0.02, 5);
    expect(ownTime(under, -0.02, backs)).toBeCloseTo(-0.02, 5);
  }
});

it('has an owner’s children stand to the end of a hold, and never run back off it, under a smooth release', () => {
  for (const p of [2, 3]) {
    const r = remapFor(
      { window: [0, 1000], curve: (u) => (2 * Math.max(0, u - 0.5)) ** p },
      0,
      true,
    );
    for (const t of [499.91, 499.95, 499.99]) {
      expect([childSpeed(r, t), childStands(r, t, false)], `${p} ${t}`).toEqual([0, true]);
      expect([childSpeed(r, t, true), childStands(r, t, true)], `${p} ${t}`).toEqual([0, true]);
    }
    for (const t of [500, 500.01, 500.05]) {
      expect(childSpeed(r, t), `${p} ${t}`).toBeGreaterThan(0);
      expect(childStands(r, t, false), `${p} ${t}`).toBe(false);
    }
    expect(childStands(r, 500, true)).toBe(true);
  }
});

it('reads an owner’s curve only inside the pass, however near an end', () => {
  const inside = (f: (u: number) => number) => (u: number) => {
    if (!(u >= 0 && u <= 1)) throw new RangeError(`read at ${u}`);
    return f(u);
  };
  const early = remapFor({ window: [0, 1000], curve: inside((u) => Math.min(2 * u, 1)) }, 0, true);
  const late = remapFor(
    { window: [0, 1000], curve: inside((u) => Math.max(0, 2 * u - 1)) },
    0,
    true,
  );
  for (const back of [false, true]) {
    for (const t of [999.99999999, 999.9999999999999])
      expect(childStands(early, t, back), `${t}`).toBe(true);
    for (const t of [1e-8, 1e-300]) expect(childStands(late, t, back), `${t}`).toBe(true);
  }
  expect(childStands(early, 1000, true)).toBe(true);
  expect(childStands(late, 0, false)).toBe(true);
});

const leaping = {
  steps: { steps: 2 },
  'a function': (u: number) => (u >= 1 ? 1 : u >= 0.5 ? 0.5 : 0),
  'doubled points': {
    linear: [
      [0, 0, 0.5],
      [0.5, 0.5, 1],
      [1, 1],
    ],
  },
} as unknown as Record<string, Easing>;
for (const [name, c] of Object.entries(leaping)) {
  it(`does not take an owner leaving by a jump for one standing still, under ${name}`, () => {
    const r = remapFor({ window: [0, 1000], curve: c }, 0, true);
    expect([0, 400, 500, 600].map((t) => childStands(r, t, false))).toEqual([
      true,
      true,
      true,
      true,
    ]);
    expect([400, 500, 600, 1000].map((t) => childStands(r, t, true))).toEqual([
      true,
      false,
      true,
      false,
    ]);
  });

  it(`stands still up to a jump it has not come to, under ${name}`, () => {
    const r = remapFor({ window: [0, 1000], curve: c }, 0, true);
    const edge = ownTime(r, 0, true);
    expect(edge).toBeLessThan(500);
    // A function cannot tell the last time before its jump from the jump.
    if (name !== 'a function') expect(childStands(r, edge, false)).toBe(true);
    expect(childStands(r, edge, true)).toBe(true);
    for (const d of [5e-8, 1e-9]) {
      for (const back of [false, true]) {
        expect(childStands(r, 500 - d, back), `${d} ${back}`).toBe(true);
        expect(childStands(r, 500 + d, back), `${d} ${back}`).toBe(true);
      }
    }
  });

  it(`leaves a child pending on a step its owner runs back off, under ${name}`, () => {
    for (const at of [500, 1000]) {
      const m = made();
      const o = m.owns({ start: 0, remap: { window: [0, 1000], curve: c }, freeze: 'after' });
      m.cue({ patch: clock, owner: o, start: 0 });
      x(m, 0);
      o.seek(at);
      o.rate = -1;
      const late = m.cue({ patch: line, owner: o, start: at });
      expect(m.timing(late).state).toBe('never');
      x(m, 0);
      expect(late.state).toBe('pending');
      x(m, 100);
      // Off the first step its children's clock is back at 0, but turned forward the owner would
      // still start it, so it waits until the owner is back at its own opening.
      expect(late.state).toBe('pending');
      x(m, at - 1);
      expect(late.state).toBe('pending');
      x(m, at);
      expect(late.state).toBe('done');
    }
  });
}

it('starts a child at the edge of an owner’s pass, whichever way a plateau there leaves it', () => {
  for (const c of [{ steps: 2 }, 'ease-in'] as Easing[]) {
    const m = made(HISTORY);
    const o = m.owns({ start: 0, remap: { window: [0, 1000], curve: c } });
    const first = m.cue({ patch: clock, owner: o, start: 0 });
    x(m, 0);
    expect(first.state).toBe('live');
    expect(x(m, 1000)).toBe(1000);
    m.seek(0);
    expect([first.state, m.probe(a).x]).toEqual(['live', 0]);
  }
  // Its curve comes to rest at the end, but its clock runs back from there.
  const m = made();
  const o = m.owns({ start: 0, remap: { window: [0, 1000], curve: 'ease-out' }, freeze: 'after' });
  m.cue({ patch: clock, owner: o, start: 0 });
  x(m, 0);
  o.seek(1000);
  o.rate = -1;
  const late = m.cue({ patch: line, owner: o, start: 1000 });
  x(m, 0);
  x(m, 100);
  expect(late.state).toBe('pending');
});

it('reports the speed and holds of an owner clock clamped to its window', () => {
  const day = 86_400_000;
  const lower = remapFor({ window: [0, day], curve: (u) => u + (1 - u) * -5e-10 }, 0, true);
  const upper = remapFor({ window: [0, day], curve: (u) => u * 1.0000000005 }, 0, true);
  expect(childSpeed(lower, 0)).toBe(0);
  expect(childSpeed(upper, day, true)).toBe(0);
  for (const back of [false, true]) {
    for (const [r, t] of [
      [lower, 0.02],
      [upper, day - 0.02],
    ] as const) {
      expect(childSpeed(r, t, back)).toBe(0);
      expect(childStands(r, t, back)).toBe(true);
    }
    expect(childSpeed(lower, 0.05, back)).toBeCloseTo(1);
    expect(childSpeed(upper, day - 0.05, back)).toBeCloseTo(1);
  }
});

it('reports speed and stillness along the clamped edges of an owner clock', () => {
  const day = 86_400_000;
  const under = remapFor({ window: [0, day], curve: (u) => u + (1 - u) * -5e-10 }, 0, true);
  const over = remapFor({ window: [0, day], curve: (u) => u * 1.0000000005 }, 0, true);
  for (const [r, held, moving, value] of [
    [under, 0.02, 0.05, 0],
    [over, day - 0.02, day - 0.05, day],
  ] as const) {
    expect(childTime(r, held)).toBe(value);
    for (const back of [false, true]) {
      expect(childSpeed(r, held, back)).toBe(0);
      expect(childStands(r, held, back)).toBe(true);
      expect(childSpeed(r, moving, back)).toBeCloseTo(1);
      expect(childStands(r, moving, back)).toBe(false);
    }
  }
  expect(childSpeed(under, 0)).toBe(0);
  expect(childSpeed(over, day, true)).toBe(0);
});

it('reads a backward function patch’s velocity below an interior remap jump and loop seam', () => {
  const square = patch<Part, Pose>(1000, (u) => ({ x: u * u }), {
    writes: ['x'],
    velocity: (u) => ({ x: 2 * u }),
  });
  const packed: Easing = { linear: [0, [0.25, 0.5], [0.75, 0.5], [1, 1], [0.5, 1]] };
  const fn: Easing = (u) => (u < 0.5 ? u / 2 : u < 1 ? (1 + u) / 2 : 0.5);
  const readings = [packed, fn].map((curve) => {
    const m = made();
    const h = m.cue({ patch: square, start: 0, loop: true, remap: { curve } });
    x(m, 0);
    h.rate = -1;
    return [500, 1000].map((t) => h.read(a, t)?.velocity);
  });
  expect(readings[0]).toEqual([0.25, 1]);
  expect(readings[1]?.[0]).toBeCloseTo(0.25, 8);
  expect(readings[1]?.[1]).toBeCloseTo(1, 8);
});
