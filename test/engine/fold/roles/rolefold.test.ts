import { describe, expect, it } from 'vitest';
import { kit, last, max, mul, sum, vec } from '../../../../src/engine/fold/channels.js';
import { role } from '../../../../src/engine/fold/roles/rolefold.js';
import { mix } from '../../../../src/engine/mix/mixer.js';
import type { Channel } from '../../../../src/types.js';
import { color } from '../../../../src/values/color/color.js';
import { difference } from '../../../../src/values/color/stack-rules.js';
import { angle, quat } from '../../../../src/values/geometry/rotation.js';
import { patch } from '../../../../src/values/motion/patch.js';

interface Member {
  value: number[];
  weight: number;
  /** A weight per axis, multiplied into `weight`. */
  axes?: number[];
}

/** What a mix shows for one subject with each member a voice in one role, at `lanes`. */
function mixed(channel: Channel<unknown>, members: Member[], lanes: boolean): number[] {
  const m = mix<number, { v: unknown }>(kit<{ v: unknown }>({ v: channel as never }), { lanes });
  m.sync(0);
  const scalar = typeof channel.rest === 'number';
  for (const mem of members)
    m.cue({
      patch: patch<number, { v: unknown }>(0, () => ({ v: scalar ? mem.value[0] : mem.value }), {
        writes: ['v'],
      }),
      subjects: [0],
      role: 'r',
      freeze: 'after',
      weight: mem.weight,
      ...(mem.axes && { axes: { v: mem.axes } }),
    });
  m.sync(16);
  const v = m.probe(0).v;
  return scalar ? [v as number] : (v as number[]);
}

/** The same members through `role`, laid out axis by axis. */
function folded(channel: Channel<number> | Channel<number[]>, members: Member[]): number[] {
  const f = role(channel);
  const k = members.length;
  const values = new Float64Array(f.axes * k);
  const weights = new Float64Array(f.axes * k);
  members.forEach((mem, i) => {
    for (let a = 0; a < f.axes; a++) {
      values[a * k + i] = mem.value[a] as number;
      weights[a * k + i] = mem.weight * (mem.axes?.[a] ?? 1);
    }
  });
  const out = new Float64Array(f.axes);
  f(values, weights, k, out, 0);
  return Array.from(out);
}

const cases: [string, () => Channel<number> | Channel<number[]>, Member[]][] = [
  ['one sum member under 1', () => sum(), [{ value: [4], weight: 0.6 }]],
  [
    'sum members past 1',
    () => sum(),
    [
      { value: [4], weight: 0.6 },
      { value: [10], weight: 0.9 },
    ],
  ],
  [
    'sum members under 1',
    () => sum(),
    [
      { value: [4], weight: 0.2 },
      { value: [-2], weight: 0.3 },
    ],
  ],
  [
    'mul',
    () => mul(),
    [
      { value: [2], weight: 0.5 },
      { value: [3], weight: 0.25 },
    ],
  ],
  [
    'max',
    () => max(),
    [
      { value: [2], weight: 0.5 },
      { value: [6], weight: 0.25 },
    ],
  ],
  [
    'angle past half a turn',
    () => angle({ turn: 360 }),
    [
      { value: [170], weight: 0.5 },
      { value: [-170], weight: 0.5 },
    ],
  ],
  [
    'angle under 1',
    () => angle({ turn: 360 }),
    [
      { value: [350], weight: 0.3 },
      { value: [20], weight: 0.2 },
    ],
  ],
  [
    'vec with an angle axis',
    () => vec([sum(), sum(), angle({ turn: 2 * Math.PI })]),
    [
      { value: [1, 2, 3], weight: 0.7 },
      { value: [5, -1, -3], weight: 0.6 },
      { value: [0, 0, 0.5], weight: 0.1 },
    ],
  ],
  [
    'vec members covering some axes',
    () => vec([sum(), sum(), sum()]),
    [
      { value: [1, 2, 3], weight: 0.8, axes: [1, 0, 1] },
      { value: [5, 6, 7], weight: 0.6, axes: [0, 1, 1] },
    ],
  ],
  [
    'vec angle axis covered by one member',
    () => vec([sum(), angle({ turn: 360 })]),
    [
      { value: [2, 300], weight: 0.5, axes: [1, 0] },
      { value: [4, 40], weight: 0.9 },
    ],
  ],
  [
    'quat',
    () => quat() as unknown as Channel<number[]>,
    [
      { value: [0, Math.sin(0.4), 0, Math.cos(0.4)], weight: 0.7 },
      { value: [Math.sin(0.9), 0, 0, Math.cos(0.9)], weight: 0.6 },
      { value: [0, 0, Math.sin(-0.3), Math.cos(-0.3)], weight: 0.2 },
    ],
  ],
  [
    'quat under 1',
    () => quat() as unknown as Channel<number[]>,
    [
      { value: [0, Math.sin(0.4), 0, Math.cos(0.4)], weight: 0.3 },
      { value: [Math.sin(0.9), 0, 0, Math.cos(0.9)], weight: 0.25 },
    ],
  ],
];

describe('role', () => {
  for (const [name, make, members] of cases)
    for (const lanes of [true, false])
      it(`gives what a mix gives: ${name}, lanes ${lanes}`, () => {
        const want = mixed(make() as Channel<unknown>, members, lanes);
        const got = folded(make(), members);
        expect(got.length).toBe(want.length);
        for (let a = 0; a < want.length; a++) expect(got[a]).toBeCloseTo(want[a] as number, 9);
      });

  it('leaves an axis no member weighs at the rest, and reports the weight taken', () => {
    const f = role(vec([mul(), mul()]) as Channel<number[]>);
    const out = new Float64Array(2);
    const taken = new Float64Array(2);
    f([3, 9, 0, 0], [0.5, 0.75, 0, 0], 2, out, 0, taken, 0);
    expect(Array.from(taken)).toEqual([1.25, 0]);
    expect(out[0]).toBeCloseTo(3 + (9 - 3) * (0.75 / 1.25), 12);
    expect(out[1]).toBe(1);
  });

  it('refuses a channel with a band', () => {
    expect(() => role(last() as unknown as Channel<number>)).toThrow(
      /role takes a channel with no band/,
    );
  });
});

it('averages large finite values without overflowing the role', () => {
  const values = [
    { value: [1e308], weight: 1 },
    { value: [1e308], weight: 1 },
  ];
  expect(folded(sum(), values)).toEqual([1e308]);
});

it('takes independent weights on a mixed-scalar vector', () => {
  const f = role(vec([sum(), mul()]));
  const out = new Float64Array(2);
  const taken = new Float64Array(2);
  f([10, 3], [0, 1], 1, out, 0, taken, 0);
  expect(Array.from(out)).toEqual([0, 3]);
  expect(Array.from(taken)).toEqual([0, 1]);
});

it('keeps a one-axis array member in a flat wide role', () => {
  const v = vec([vec(1, sum()), quat()]);
  expect(folded(v, [{ value: [4, 0, 0, 0, 1], weight: 1 }])).toEqual([4, 0, 0, 0, 1]);
});

it('averages the directions of an angle in a mixed vector in either fold path', () => {
  const v = vec([mul(), angle({ turn: 360 })]);
  const members = [120, 240, 0].map((heading) => ({ value: [1, heading], weight: 1 }));
  expect(mixed(v as Channel<unknown>, members, false)).toEqual([1, 0]);
  expect(mixed(v as Channel<unknown>, members, true)).toEqual([1, 0]);
});

it('reads every axis before writing overlapping results', () => {
  const values = Float64Array.of(2, 4, 10, 20);
  role(vec(2, sum()))(values, Float64Array.of(0.5, 0.5, 0.5, 0.5), 2, values, 2);
  expect([...values]).toEqual([2, 4, 3, 15]);
});

it('resolves a role vector with an angle and a rest-less member', () => {
  expect(
    mixed(
      vec([angle(), last<number>()]) as Channel<unknown>,
      [{ value: [30, 2], weight: 1 }],
      false,
    ),
  ).toEqual([30, 2]);
});

it('buffers mixed vector results and totals before writing over their inputs', () => {
  const values = Float64Array.of(4, 3, 0);
  const weights = Float64Array.of(0.5, 1, 0);
  role(vec([sum(), mul()]))(values, weights, 1, values, 1, weights, 1);
  expect([...values]).toEqual([4, 2, 3]);
  expect([...weights]).toEqual([0.5, 0.5, 1]);
});

it('reads quaternion members before writing back to overlapping flat inputs', () => {
  const channel = vec([sum(), quat()]);
  const values = Float64Array.of(4, 0, 0, 0, 1, 0);
  const weights = Float64Array.of(0.5, 1, 1, 1, 1, 0);
  role(channel)(values, weights, 1, values, 1, weights, 1);
  expect([...values]).toEqual([4, 2, 0, 0, 0, 1]);
  expect([...weights]).toEqual([0.5, 0.5, 1, 1, 1, 1]);
});

it.each([
  vec([vec([angle({ turn: 360 }), sum()]), sum()]),
  vec([vec([vec([angle({ turn: 360 }), sum()]), sum()]), sum()]),
  vec([vec([angle({ turn: 360 })]), mul()]),
  vec([vec(1, angle({ turn: 360 })), mul()]),
])('uses the same circular mean for nested headings in a flat role and mix', (channel) => {
  const members = [120, 240, 0].map((heading) => ({
    value: [heading, ...(channel.rest ?? []).slice(1)],
    weight: 1,
  }));
  expect(folded(channel, members)).toEqual(mixed(channel as Channel<unknown>, members, false));
});

it.each([true, false])(
  'fills short scalar vector role contributions from rest (lanes %s)',
  (lanes) => {
    const width: number = Number(3);
    expect(
      mixed(vec(width, sum()) as Channel<unknown>, [{ value: [4, 5], weight: 1 }], lanes),
    ).toEqual([4, 5, 0]);
    expect(
      mixed(
        vec([sum(), mul(), sum()]) as Channel<unknown>,
        [
          { value: [4, 5], weight: 0.5 },
          { value: [6, 7], weight: 0.5 },
        ],
        lanes,
      ),
    ).toEqual([5, 6, 0]);
  },
);

it.each([true, false])(
  'calls the wide sibling’s interpolation with its receiver (lanes %s)',
  (lanes) => {
    const tint = color(difference());
    const rest = tint.rest as number[];
    const xy = {
      ...vec(2, sum()),
      lerp(a, b, u) {
        const origin = this.rest as number[];
        return origin.map((x, i) => (a[i] ?? x) * (1 - u) + (b[i] ?? x) * u);
      },
    } satisfies Channel<number[]>;
    const channel = vec([tint, xy]);
    const members = [2, 8].map((x) => ({ value: [...rest, x, x + 2], weight: 0.5 }));
    expect(mixed(channel as Channel<unknown>, members, lanes).slice(-2)).toEqual([5, 7]);
  },
);

it.each([true, false])('chooses each stock last member by weight (lanes %s)', (lanes) => {
  const members = [0.2, 0.3, 0.4].map((weight, i) => ({
    value: [i + 1, i + 1],
    weight,
  }));
  expect(mixed(vec(2, last<number>()) as Channel<unknown>, members, lanes)).toEqual([3, 3]);
  const blend = last<number>({ lerp: (a, b, u) => a + (b - a) * u });
  for (const channel of [vec([last<number>(), blend]), vec([vec(1, last<number>()), blend])]) {
    const pose = mixed(channel as Channel<unknown>, members, lanes);
    expect(pose[0]).toBe(3);
    expect(pose[1]).toBeCloseTo(2 / 0.9);
    expect(
      mixed(
        channel as Channel<unknown>,
        [
          { value: [1, 1], weight: 0.5 },
          { value: [2, 2], weight: 0.5 },
        ],
        lanes,
      ),
    ).toEqual([2, 1.5]);
  }
});

it('preserves packed results and weights through a nested flat role fold', () => {
  const inner = new Float64Array(3);
  const result = new Float64Array(3);
  const taken = new Float64Array(3);
  let reading = false;
  const pair = {
    kind: 'pair',
    rest: [0, 0],
    merge: (_a, b) => b,
    scale: (value, weight) => value.map((axis) => axis * weight),
    lerp: (a, b, u) => a.map((axis, i) => axis + ((b[i] ?? 0) - axis) * u),
    fold: (_base, value) => {
      if (!reading) {
        reading = true;
        try {
          flat([30, 5, 6], [1, 1, 1], 1, inner, 0);
        } finally {
          reading = false;
        }
      }
      return value;
    },
  } satisfies Channel<number[]>;
  const flat = role(vec([sum(), pair]) as Channel<number[]>);
  flat([10, 2, 3], [0.5, 1, 1], 1, result, 0, taken);
  expect(Array.from(inner)).toEqual([30, 5, 6]);
  expect(Array.from(result)).toEqual([5, 2, 3]);
  expect(Array.from(taken)).toEqual([0.5, 1, 1]);
});
