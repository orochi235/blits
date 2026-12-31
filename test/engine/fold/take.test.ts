import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { fold } from '../../../src/engine/fold/stack.js';
import { kit, last, mean, mix, patch, vec } from '../../../src/index.js';
import type { Channel, Kit, Resting } from '../../../src/types.js';

/** Folds `deltas` in order, each by a voice of its own. */
type Folds = <O>(channels: Kit<O>, deltas: readonly Partial<O>[]) => O;

const mixed =
  (role?: string): Folds =>
  <O>(channels: Kit<O>, deltas: readonly Partial<O>[]) => {
    const m = mix<string, O>(channels, { lanes: false });
    for (const delta of deltas)
      m.cue({
        patch: patch<string, O>(0, () => delta, { writes: Object.keys(delta) as (keyof O)[] }),
        ...(role === undefined ? {} : { role }),
      });
    m.sync(0);
    return m.probe('a');
  };

const ways: [string, Folds][] = [
  ['the standalone fold', fold],
  ['a mix', mixed()],
  ['a role', mixed('r')],
];

describe.each(ways)('what %s puts in a pose', (_name, folds) => {
  it('is a copy of a plain object, first or merged, on last and mean', () => {
    const a = { color: 'red', at: [1] };
    const b = { color: 'blue', at: [2] };
    const step = (x: typeof a, y: typeof a, u: number) => (u < 0.5 ? x : y);
    const channels = kit<{ l?: typeof a; m?: typeof a }>({
      l: last<typeof a>(),
      m: mean<typeof a>({ lerp: step }),
    });
    for (const deltas of [
      [{ l: a, m: a }],
      [
        { l: a, m: a },
        { l: b, m: b },
      ],
    ]) {
      const given = deltas.at(-1) as { l: typeof a; m: typeof a };
      const pose = folds(channels, deltas);
      expect(pose).toEqual(given);
      for (const v of [pose.l, pose.m] as (typeof a)[]) {
        expect(v).not.toBe(given.l);
        expect(v.at).not.toBe(given.l.at);
      }
    }
  });

  it('keeps what a channel knows by each array it made', () => {
    const units = new WeakMap<object, string>();
    const tag = (v: readonly number[], unit: string | undefined): number[] => {
      const out = [...v];
      units.set(out, unit ?? 'none');
      return out;
    };
    const base: Channel<number[]> = {
      copy: (v) => tag(v, units.get(v)),
      merge: (_a, b) => b,
      lerp: (_a, b) => b,
    };
    const channels = kit<{ rested: number[]; longer: number[]; l?: number[]; m?: number[] }>({
      rested: { ...base, rest: tag([0, 0], 'px'), scale: (v) => tag(v, units.get(v)) },
      longer: { ...base, rest: tag([0], 'px'), scale: (v) => tag(v, units.get(v)) },
      l: base,
      m: Object.assign(mean<number[]>({ lerp: (_a, b) => b }), { copy: base.copy }),
    });
    const em = () => tag([1, 2], 'em');
    const delta = () => ({ rested: em(), longer: em(), l: em(), m: em() });
    for (const deltas of [[delta()], [delta(), delta()]]) {
      const pose = folds(channels, deltas) as Record<string, number[]>;
      for (const key of ['rested', 'longer', 'l', 'm']) {
        expect(pose[key]).toEqual([1, 2]);
        expect(units.get(pose[key] as number[])).toBe('em');
      }
    }
  });

  it('never writes into an array the channel froze, merging or clamping', () => {
    const frozen: Resting<readonly number[]> = {
      rest: [0, 0],
      bounds: [0, 2.5],
      copy: (v) => Object.freeze([...v]),
      merge: (_a, b) => b,
      scale: (v) => v,
      lerp: (a, b, u) => (u < 0.5 ? a : b),
    };
    const pose = folds(kit<{ v: readonly number[] }>({ v: frozen }), [{ v: [2, 3] }]);
    expect(pose.v).toEqual([2, 2.5]);
    expect(Object.isFrozen(pose.v)).toBe(true);
  });
});

it('hands merge the objects contributed, so a channel can know one by identity', () => {
  interface Item {
    n: number;
  }
  const once: Channel<Item> = {
    merge: (a, b) => (a === b ? a : { n: a.n + b.n }),
    lerp: (a) => a,
  };
  const channels = kit<{ item?: Item }>({ item: once });
  const item = { n: 1 };
  for (const folds of [fold, mixed()]) {
    const pose = folds(channels, [{ item }, { item }]);
    expect(pose.item).toEqual({ n: 1 });
    expect(pose.item).not.toBe(item);
    expect(folds(channels, [{ item }, { item: { n: 1 } }]).item).toEqual({ n: 2 });
  }
});

it('leaves no object of a patch’s in the output of a probe that threw', () => {
  const item = { n: 1 };
  const m = mix<string, { item?: typeof item }>(kit<{ item?: typeof item }>({ item: last() }));
  m.cue({ patch: patch(0, () => ({ item }), { writes: ['item'] }) });
  m.cue({
    patch: patch<string, { item?: typeof item }>(
      0,
      () => {
        throw new Error('partway');
      },
      { writes: ['item'] },
    ),
  });
  m.sync(0);
  const out: { item?: typeof item } = {};
  expect(() => m.probe('a', out)).toThrow('partway');
  expect(out.item).not.toBe(item);
});

it('compares a bounded rest as the channel’s own copy makes it', () => {
  const Foreign = runInNewContext('Float32Array') as typeof Float32Array;
  const channel: Resting<Float32Array> = {
    rest: new Foreign([1]),
    bounds: [0.2, 0.8],
    copy: (v) => new Foreign(v),
    equals: (a, b) => a instanceof Foreign && b instanceof Foreign && a[0] === b[0],
    merge: (_a, b) => b,
    lerp: (a) => a,
    scale: (v) => v,
  };
  const m = mix<null, { f: Float32Array }>(kit({ f: channel }));
  m.sync(0);
  m.probe(null);
  expect(m.atRest(null)).toBe(true);
});

describe.each(ways)('mean ownership in %s', (_name, folds) => {
  it('copies each accumulator once, including stock vector interpolation', () => {
    const copied = new WeakSet<object>();
    const point = mean<{ x: number }>({ lerp: (a, b, u) => ({ x: a.x + (b.x - a.x) * u }) });
    point.copy = (v) => {
      expect(copied.has(v)).toBe(false);
      const result = { ...v };
      copied.add(result);
      return result;
    };
    const vector = vec(2, mean());
    vector.copy = (v) => {
      const result: [number, number] = [...v];
      Object.freeze(result);
      return result;
    };
    const channels = kit<{ point?: { x: number }; vector?: [number, number] }>({ point, vector });
    const deltas: { point: { x: number }; vector: [number, number] }[] = [2, 6, 10].map((x) => ({
      point: { x },
      vector: [x, x],
    }));
    for (const n of [1, 2, 3]) {
      const pose = folds(channels, deltas.slice(0, n));
      expect(pose.point?.x).toBe(2 * n);
      expect(pose.vector).toEqual([2 * n, 2 * n]);
      expect(Object.isFrozen(pose.vector)).toBe(true);
    }
  });
});

it.each([undefined, 'r'])('keeps a mean writer’s buffer stable with role %s', (role) => {
  const channels = kit<{ point?: { x: number } }>({
    point: mean({
      lerp: (a: { x: number }, b: { x: number }, u) => ({ x: a.x + (b.x - a.x) * u }),
    }),
  });
  const buffer = { x: 0 };
  const shared = patch<null, { point?: { x: number } }>(
    100,
    (phase) => {
      buffer.x = phase * 10;
      return { point: buffer };
    },
    { writes: ['point'] },
  );
  const m = mix<null, { point?: { x: number } }>(channels, { lanes: false });
  m.sync(0);
  m.cue({ patch: shared, ...(role === undefined ? {} : { role }) });
  m.sync(40);
  m.cue({ patch: shared, ...(role === undefined ? {} : { role }) });
  m.sync(60);
  expect(m.probe(null).point?.x).toBe(4);
});

it('clamps only numeric elements of a mixed tuple', () => {
  const channel = last<[number, string]>();
  channel.bounds = [0, 100];
  const channels = kit<{ value?: [number, string] }>({ value: channel });
  for (const folds of [fold, mixed()]) {
    expect(folds(channels, [{ value: [120, '2026'] }]).value).toEqual([100, '2026']);
  }
});

it('releases lent values when a sealed output refuses deletion', () => {
  const original = new Error('copy failed');
  const rest = { n: 0 };
  const bad = { n: 1 };
  const other = { n: 2 };
  const channels = kit({
    first: {
      rest,
      merge: (_a, b) => b,
      scale: (v) => v,
      lerp: (_a, b) => b,
      copy: (v) => {
        if (v === bad) throw original;
        return { ...v };
      },
    },
    second: {
      rest,
      merge: (_a, b) => b,
      scale: (v) => v,
      lerp: (_a, b) => b,
    },
  });
  const m = mix<string, { first: typeof rest; second: typeof rest }>(channels, { lanes: false });
  m.cue({
    patch: patch(0, () => ({ first: bad, second: other }), { writes: ['first', 'second'] }),
  });
  m.sync(0);
  const output = Object.seal({ first: rest, second: rest });
  expect(() => m.probe('a', output)).toThrow(original);
  expect(output.first).not.toBe(bad);
  expect(output.second).not.toBe(other);
  expect(fold(kit<{ item?: typeof rest }>({ item: last() }), [{ item: other }]).item).toEqual(
    other,
  );
});

it('recognizes copied native values in a rest', () => {
  const pairs = [
    [/draft/i, /final/i],
    [new Error('draft'), new Error('final')],
    [Object(2) as object, Object(3) as object],
    [Object('draft') as object, Object('final') as object],
    [Object(true) as object, Object(false) as object],
    [Object(2n) as object, Object(3n) as object],
  ];
  for (const [value, different] of pairs) {
    const rest = { value };
    const channel: Resting<typeof rest> = {
      rest,
      scale: (v) => v,
      merge: (_a, b) => b,
      lerp: (_a, b) => b,
    };
    const m = mix<null, { v: typeof rest }>(kit({ v: channel }), { lanes: false });
    m.sync(0);
    expect(m.atRest(null)).toBe(true);
    m.cue({ patch: patch(0, () => ({ v: { value: different } }), { writes: ['v'] }) });
    expect(m.atRest(null)).toBe(false);
  }
});

describe.each(ways)('bounded copies in %s', (_name, folds) => {
  it('keeps metadata on frozen clamped arrays', () => {
    const units = new WeakMap<object, string>();
    const tag = (v: readonly number[], unit: string | undefined) => {
      const out = Object.freeze([...v]);
      if (unit !== undefined) units.set(out, unit);
      return out;
    };
    const value: Resting<readonly number[]> = {
      bounds: [0, 2.5],
      rest: tag([0, 3], 'px'),
      copy: (v) => tag(v, units.get(v)),
      clamp: (v, [lo, hi]) =>
        tag(
          v.map((x) => Math.max(lo, Math.min(x, hi))),
          units.get(v),
        ),
      merge: (_a, b) => b,
      scale: (v) => v,
      lerp: (_a, b) => b,
      equals: (a, b) => a.every((v, i) => v === b[i]) && units.get(a) === units.get(b),
    };
    const channels = kit<{ value: readonly number[] }>({ value });
    const pose = folds(channels, [{ value: tag([2, 3], 'em') }]);
    expect(pose.value).toEqual([2, 2.5]);
    expect(units.get(pose.value)).toBe('em');
    expect(Object.isFrozen(pose.value)).toBe(true);
    expect(mix<null, { value: readonly number[] }>(channels).atRest(null)).toBe(true);
  });
});

describe.each(ways)('scratch merge results in %s', (name, folds) => {
  it('keeps the value returned for each field through later merges', () => {
    const scratch = { n: 0 };
    const channel: Resting<{ n: number }> = {
      rest: { n: 0 },
      scale: (v) => v,
      merge: (a, b) => {
        scratch.n = a.n + b.n;
        return scratch;
      },
      lerp: (_a, b) => b,
      copy: (v) => ({ ...v }),
    };
    const channels = kit({ a: channel, b: channel });
    const deltas = [
      { a: { n: 2 }, b: { n: 7 } },
      { a: { n: 3 }, b: { n: 11 } },
    ];
    if (name === 'a role') {
      // One role contributes one result to each field.
      expect(folds(channels, deltas.slice(0, 1))).toEqual(deltas[0]);
    } else {
      expect(folds(channels, deltas)).toEqual({ a: { n: 5 }, b: { n: 18 } });
    }
  });
});
