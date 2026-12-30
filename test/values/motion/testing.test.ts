import { describe, expect, it } from 'vitest';
import { kit, max, mul, sum } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import { checkPatch, setting } from '../../../src/testing.js';
import { quat } from '../../../src/values/geometry/rotation.js';
import { wave } from '../../../src/values/motion/easing/wave.js';
import { glide, spring } from '../../../src/values/motion/motion.js';
import { keys, patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
  gain: number;
}
const K = kit<Pose>({ x: sum(), gain: mul() });
interface Part {
  id: string;
  hue?: number;
}
const subject: Part = { id: 'a' };

const integrator = (more: Partial<Parameters<typeof patch<Part, Pose, { x: number }>>[2]> = {}) =>
  patch<Part, Pose, { x: number }>(0, (_p, _s, st) => ({ x: st.state.x }), {
    writes: ['x'],
    state: () => ({ x: 0 }),
    step: (s, dt) => {
      s.x += (50 - s.x) * Math.min(1, dt / 200);
    },
    ...more,
  });

describe('setting', () => {
  it('keeps per owner and collects what is sent', () => {
    const s = setting<void>({ elapsed: 120 });
    const owner = {};
    expect(s.keep(owner, () => ({ n: 1 }))).toBe(s.keep(owner, () => ({ n: 2 })));
    s.send('hit');
    expect(s.sent).toEqual(['hit']);
    expect(s.elapsed).toBe(120);
    expect(s.weight).toBe(1);
  });

  it('is read-only to a patch', () => {
    const p = patch<Part, Pose>(
      1000,
      (_phase, _subject, s) => {
        // @ts-expect-error: a patch reads its setting and never writes it.
        s.weight = 0;
        // @ts-expect-error: nor its state, which it may change in place.
        s.state = undefined;
        return { x: s.elapsed };
      },
      { writes: ['x'] },
    );
    expect(p.at(0, subject, setting({ elapsed: 5 }))).toEqual({ x: 5 });
  });
});

describe('checkPatch', () => {
  it('passes the stock forms and a well-made stateful patch', () => {
    const ramp = keys<Part, Pose>(300, [
      { at: 0, delta: { gain: 1 } },
      { at: 1, delta: { gain: 0.2 } },
    ]);
    expect(checkPatch(ramp, { subject, kit: K })).toEqual([]);
    expect(checkPatch(spring<Part, Pose>('x', { to: 10 }), { subject, kit: K })).toEqual([]);
    const packed = {
      ...integrator({ pack: (s) => s.x, unpack: (d) => ({ x: d as number }) }),
      clone: (s: { x: number }) => ({ ...s }),
    };
    expect(checkPatch(packed, { subject, kit: K })).toEqual([]);
  });

  it('names each problem', () => {
    let calls = 0;
    const made = patch<Part, Pose, { x: number }>(
      100,
      (p, s, st) => {
        s.hue = p;
        return { x: st.state.x + calls++, gain: 1 } as Partial<Pose>;
      },
      {
        writes: ['x'],
        reads: ['scroll'],
        state: () => ({ x: 0 }),
        step: (s) => {
          s.x += Math.random();
        },
        pack: (s) => s.x,
      },
    );
    const bad = { ...made, clone: (s: { x: number }) => s };
    expect(
      checkPatch(bad, { subject: { id: 'b' }, kit: kit<Pose>({ x: max(), gain: mul() }) }),
    ).toEqual([
      'reads host.scroll, which the host given lacks',
      'at() writes gain, which is not in writes',
      'step() lands somewhere else from the same start and steps',
      'clone() hands back the state itself, not a copy',
      'pack and unpack come as a pair',
      'at(), step() or state() changed the subject',
    ]);
  });

  it('names a state shared between subjects', () => {
    const one = { x: 0 };
    expect(checkPatch(integrator({ state: () => one }), { subject })).toEqual([
      'state() hands every subject the same object, so they share state',
    ]);
  });

  it('says where a kit does not fit', () => {
    const p = patch<Part, Pose>(100, () => ({ x: 1 }), { writes: ['x'], kit: { x: sum() } });
    expect(checkPatch(p, { subject, kit: kit<Pose>({ x: max(), gain: mul() }) })).toEqual([
      'blits: channel x is max in this kit, but the patch was written for sum',
    ]);
  });
});

describe('checkPatch on what a mix allows', () => {
  const counter = (more: Partial<Parameters<typeof patch<Part, Pose, { n: number }>>[2]> = {}) =>
    patch<Part, Pose, { n: number }>(100, (_p, _s, st) => ({ x: st.state.n }), {
      writes: ['x'],
      state: () => ({ n: 0 }),
      step: (s) => {
        s.n++;
      },
      ...more,
    });

  it('keeps one setting.keep store from step to at, and counts elapsed through the steps', () => {
    const owner = {};
    // Read after every step, the warmup's included: each read finds the steps played by then.
    const counted = (tick: number) =>
      patch<Part, Pose>(
        100,
        (_p, _s, st) => {
          const { n } = st.keep(owner, () => ({ n: 0 }));
          if (n !== Math.min(3, Math.round(st.elapsed / tick)))
            throw new Error(`at() reads ${n} kept`);
          return { x: n };
        },
        {
          writes: ['x'],
          state: () => undefined,
          step: (_s, _dt, _subject, st) => {
            st.keep(owner, () => ({ n: 0 })).n++;
            if (st.elapsed > 100) throw new Error('past 100 ms');
          },
        },
      );
    expect(checkPatch(counted(1000 / 60), { subject, steps: 3 })).toEqual([]);
    expect(checkPatch(counted(50), { subject, stepMs: 50, steps: 3 })).toEqual([
      'step() threw: past 100 ms',
    ]);
  });

  it('takes a subject with a function on it, a NaN in it, or a cycle through it', () => {
    const odd = { id: 'odd', onHit: () => {}, measured: Number.NaN } as Part & { self?: unknown };
    odd.self = odd;
    expect(checkPatch(counter(), { subject: odd })).toEqual([]);
  });

  it('takes a numeric channel declared in writes', () => {
    const p = patch<Part, { 0: number }>(100, () => ({ 0: 1 }), { writes: [0] });
    expect(checkPatch(p, { subject })).toEqual([]);
  });

  it('sees a change to a Map, a Set or a Date on the subject', () => {
    const rich = { id: 'r', seen: new Map([['a', 1]]), tags: new Set(['t']), at: new Date(5) };
    const p = (touch: (s: typeof rich) => void) =>
      patch<typeof rich, Pose>(
        100,
        (_p, s) => {
          touch(s);
          return { x: 1 };
        },
        { writes: ['x'] },
      );
    for (const touch of [
      (s: typeof rich) => s.seen.set(`k${s.seen.size}`, 2),
      (s: typeof rich) => s.tags.add(`t${s.tags.size}`),
      (s: typeof rich) => s.at.setTime(s.at.getTime() + 1),
    ])
      expect(checkPatch(p(touch), { subject: rich })).toEqual([
        'at(), step() or state() changed the subject',
      ]);
  });

  it('sees a step that lands somewhere else inside a Map', () => {
    let seed = 0;
    const p = patch<Part, Pose, Map<string, number>>(100, () => ({ x: 1 }), {
      writes: ['x'],
      state: () => new Map(),
      step: (s) => {
        s.set('r', seed++);
      },
    });
    expect(checkPatch(p, { subject })).toEqual([
      'step() lands somewhere else from the same start and steps',
    ]);
  });

  it('returns a callback that throws as a problem rather than throwing', () => {
    const boom = () => {
      throw new Error('boom');
    };
    expect(checkPatch(counter({ step: boom }), { subject })).toEqual(['step() threw: boom']);
    const p = { ...counter({ pack: boom, unpack: () => ({ n: 0 }) }), clone: boom };
    expect(checkPatch(p, { subject })).toEqual(['pack() threw: boom', 'clone() threw: boom']);
  });

  it('sees clone or pack change the state it was given', () => {
    const p = {
      ...counter({
        pack: (s) => {
          s.n = 0;
          return { n: 0 };
        },
        unpack: (d) => d as { n: number },
      }),
      clone: (s: { n: number }) => {
        s.n++;
        return { ...s };
      },
    };
    expect(checkPatch(p, { subject })).toEqual([
      'pack() changed the state it was given',
      'clone() changed the state it was given',
      'clone() gives a state unequal to the one it was given',
      'unpack(pack(state)) through structuredClone gives another state',
    ]);
  });

  it('sees a clone that shares a nested object with its state', () => {
    const p = patch<Part, Pose, { v: { n: number } }>(100, (_p, _s, st) => ({ x: st.state.v.n }), {
      writes: ['x'],
      state: () => ({ v: { n: 0 } }),
      clone: (s) => ({ ...s }),
    });
    expect(checkPatch(p, { subject })).toEqual([
      'clone() shares state.v with the state it was given, so changing the copy changes it',
    ]);
  });

  it('packs through structuredClone, so a Map or a typed array survives as it would in a store', () => {
    const p = patch<Part, Pose, { m: Map<string, Float32Array> }>(100, () => ({ x: 1 }), {
      writes: ['x'],
      state: () => ({ m: new Map([['a', new Float32Array([1, 2])]]) }),
      pack: (s) => s.m,
      unpack: (d) => ({ m: new Map(d as Map<string, Float32Array>) }),
    });
    expect(checkPatch(p, { subject })).toEqual([]);
  });
});

it('only samples an endless patch at a finite phase-zero timestamp', () => {
  const seen: number[] = [];
  const p = patch<Part, Pose>(
    Infinity,
    (phase, _subject, st) => {
      expect(Number.isFinite(st.timestamp)).toBe(true);
      seen.push(phase);
      return { x: 1 };
    },
    { writes: ['x'] },
  );
  expect(checkPatch(p, { subject })).toEqual([]);
  expect(seen).toEqual([0, 0, 0, 0]);
});

it('retains stray writes from both sides of a thrown phase', () => {
  const p = patch<Part, Pose>(
    100,
    (phase) => {
      if (phase === 0.5) throw new Error('bad phase');
      return phase < 0.5 ? { x: 1, early: 1 } : { x: 1, late: 1 };
    },
    { writes: ['x'] },
  );
  expect(checkPatch(p, { subject })).toEqual([
    'at() threw: bad phase',
    'at() writes early, which is not in writes',
    'at() writes late, which is not in writes',
  ]);
});

it('reports data the default state clone cannot copy', () => {
  const helper = () => 1;
  const p = patch<Part, Pose, { helper(): number }>(0, () => ({ x: 1 }), {
    writes: ['x'],
    state: () => ({ helper }),
  });
  expect(checkPatch(p, { subject })).toEqual([expect.stringMatching(/^default clone\(\) threw:/)]);
});

it('refuses recursive keep initialization and can retry after it fails', () => {
  const current = setting();
  const owner = {};
  expect(() => current.keep(owner, () => current.keep(owner, () => 1))).toThrow(/recursively/);
  expect(current.keep(owner, () => 2)).toBe(2);
});

it('leaves a fresh spring without any live subject slots', () => {
  const p = spring<Part, Pose>('x', { from: 0, to: 1 });
  expect(checkPatch(p, { subject, kit: K })).toEqual([]);
  expect(p.read(subject, 0)).toBeUndefined();
});

it('reports motion bounds a quaternion channel does not support', () => {
  type Rotation = { q: [number, number, number, number] };
  const p = glide<Part, Rotation, Rotation['q']>('q', {
    from: [0, 0, 0, 1],
    bounds: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
    ],
  });
  expect(checkPatch(p, { subject, kit: kit<Rotation>({ q: quat() }) })).toContainEqual(
    expect.stringMatching(/glide it without bounds/),
  );
});

it('rejects the same incomplete wave writes as cue', () => {
  const p = {
    ...wave<Part, Pose>(100, { depth: { x: 1, gain: 1 } }),
    writes: ['x'] as const,
    at: () => ({ x: 1 }),
  };
  expect(checkPatch(p, { subject, kit: K })).toEqual([
    "blits: the wave has depth for gain; set the patch's writes to match",
  ]);
});

it('uses the kit channel interpolator for keyed patches', () => {
  const k = kit<Pose>({
    x: {
      ...sum(),
      lerp: () => {
        throw new Error('kit interpolation');
      },
    },
    gain: mul(),
  });
  const p = keys<Part, Pose>(100, [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 1 } },
  ]);
  expect(checkPatch(p, { subject, kit: k })).toEqual(['at() threw: kit interpolation']);
});

it('checks fresh motion initialization even when a live run already exists', () => {
  const current = { id: 'live', hue: 1 };
  const p = spring<typeof current, Pose>('x', {
    from: ({ hue }) => {
      if (hue === 0) throw new Error('pose missing');
      return hue;
    },
    to: 2,
  });
  const m = mix<typeof current, Pose>(K);
  m.cue({ patch: p });
  m.sync(0);
  expect(m.probe(current).x).toBe(1);
  current.hue = 0;
  expect(checkPatch(p, { subject: current })).toEqual(['at() threw: pose missing']);
  expect(p.read(current, 0)?.value).toBe(1);
});

it('checks for unmatched serialization hooks even with no explicit state', () => {
  const p = {
    ...patch<Part, Pose>(0, (_p, _s, at) => ({ x: at.keep(subject, () => 1) }), { writes: ['x'] }),
    pack: () => [],
  };
  expect(checkPatch(p, { subject })).toEqual(['pack and unpack come as a pair']);
});

it('accepts callable hosts with declared fields', () => {
  const host = Object.assign(() => {}, { gain: 2 });
  const p = patch<Part, Pose, void, typeof host>(0, (_phase, _s, at) => ({ x: at.host.gain }), {
    writes: ['x'],
    reads: ['gain'],
  });
  expect(checkPatch(p, { subject, host })).toEqual([]);
});

it('reads supplied stops instead of a keyed fallback when no kit is given', () => {
  const keyed = keys<Part, Pose>(100, [
    { at: 0, delta: { x: 0 } },
    { at: 1, delta: { x: 1 } },
  ]);
  const p = {
    ...keyed,
    at() {
      throw new Error('fallback should not run');
    },
  };
  expect(checkPatch(p, { subject })).toEqual([]);
});

it('uses the channel’s motion space while initializing a fresh subject', () => {
  type Q = { q: [number, number, number, number] };
  const p = spring<Part, Q, number[]>('q' as never, { from: [1, 0, 0], to: [0, 1, 0] });
  expect(checkPatch(p, { subject, kit: { q: quat() } })).toEqual([
    expect.stringMatching(/at\(\) threw:/),
  ]);
});

it('diagnoses inherited enumerable writes', () => {
  const p = patch<Part, Pose>(0, () => Object.setPrototypeOf({ x: 1 }, { gain: 2 }), {
    writes: ['x'],
  });
  expect(checkPatch(p, { subject })).toEqual(['at() writes gain, which is not in writes']);
});
