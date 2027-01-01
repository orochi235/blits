import {
  affine,
  color,
  kit,
  matrix,
  mix,
  overlay,
  patch,
  type Resting,
  sum,
  vec,
  watched,
} from '@msb235/blits';
import { expect, it } from 'vitest';
import { flatten, readPose } from '../src/pose.js';
import { sampleOf } from '../src/samples.js';

interface Pose {
  x: number;
  tint: number[];
  stack: number[];
  at: number[];
}
const K = kit<Pose>({ x: sum(), tint: color(), stack: color(overlay()), at: affine() });

function setup() {
  const m = mix<string, Pose>(K, { name: 'pose-read' });
  const e = watched()
    .entries()
    .find((w) => w.mix === (m as unknown));
  if (e === undefined) throw new Error('not watched');
  const lay = (L: number, cov: number) =>
    patch<string, Pose>(
      0,
      () => ({
        x: 2,
        tint: [L * cov, 0, 0, cov],
        stack: [L, 0, 0, 1],
        at: matrix({ x: 5, rotate: 0.5 }),
      }),
      { writes: ['x', 'tint', 'stack', 'at'] },
    );
  m.cue({ patch: lay(0.4, 1), subjects: ['s'] });
  m.cue({ patch: lay(0.8, 1), subjects: ['s'], weight: 0.5 });
  m.sync(0);
  return { pose: m.probe('s'), e, close: () => m.close() };
}

it('reads a color channel as the CSS colors it shows, an ordered mode with its layers', () => {
  const { pose, e, close } = setup();
  const { colors, values } = readPose(pose, e);
  expect(colors.tint).toHaveLength(1);
  expect(colors.tint?.[0]).toMatch(/^oklab\(/);
  expect(colors.stack).toHaveLength(3);
  expect(colors.stack?.[1]).toMatch(/^color\(srgb-linear .* \/ 1\)$/);
  expect(colors.stack?.[2]).toMatch(/\/ 0\.5\)$/);
  expect(Object.keys(values).some((k) => k.startsWith('tint') || k.startsWith('stack'))).toBe(
    false,
  );
  close();
});

it('reads an affine channel as its parts, and any other channel as its numbers', () => {
  const { pose, e, close } = setup();
  const { values } = readPose(pose, e);
  expect(values.x).toBe(3);
  const back = matrix({
    x: values['at.x'],
    y: values['at.y'],
    rotate: values['at.rotate'],
    skew: values['at.skew'],
    scaleX: values['at.scaleX'],
    scaleY: values['at.scaleY'],
  });
  back.forEach((n, i) => {
    expect(n).toBeCloseTo(pose.at[i] as number, 9);
  });
  expect(values['at.rotate']).toBeGreaterThan(0.5);
  expect(Object.keys(values).filter((k) => k.startsWith('at'))).toEqual([
    'at.x',
    'at.y',
    'at.rotate',
    'at.skew',
    'at.scaleX',
    'at.scaleY',
  ]);
  close();
});

it('preserves prototype keys and distinguishes literal names from generated paths', () => {
  const values = flatten({
    ['__proto__']: 7,
    'position[0]': 5,
    position: [9],
    nested: { 'a.b': 6 },
  });
  expect(Object.entries(values)).toEqual([
    ['__proto__', 7],
    ['["position[0]"]', 5],
    ['position[0]', 9],
    ['nested["a.b"]', 6],
  ]);
  const pose = readPose(
    { at: matrix({ x: 5 }), 'at.x': 7, ['__proto__']: [0.4, 0, 0, 1] },
    { channels: ['at', 'at.x', '__proto__'], kinds: ['affine', 'sum', 'color(oklab)'] },
  );
  expect(pose.values['at.x']).toBe(5);
  expect(pose.values['["at.x"]']).toBe(7);
  expect(Object.hasOwn(pose.colors, '__proto__')).toBe(true);
});

it('reads nested and shared values while omitting circular edges', () => {
  const shared = { transform: { offset: { x: 5 } } };
  const pose = { body: shared, other: shared, cycle: {} };
  pose.cycle = pose;
  expect(flatten(pose)).toEqual({ 'body.transform.offset.x': 5, 'other.transform.offset.x': 5 });
});

it('keys a channel alike pulled, probed and read, an array of one number too', () => {
  interface One {
    custom: number[];
    bare: number[];
    vec: number[];
    x: number;
  }
  const own = (kind?: string): Resting<number[]> => ({
    rest: [0],
    fold: (acc, v, w) => [(acc[0] as number) + (v[0] as number) * w],
    merge: (a, b) => [(a[0] as number) + (b[0] as number)],
    scale: (v, w) => [(v[0] as number) * w],
    lerp: (a, b, u) => [(a[0] as number) * (1 - u) + (b[0] as number) * u],
    ...(kind === undefined ? {} : { kind }),
  });
  const m = mix<string, One>(
    kit<One>({ custom: own('offset'), bare: own(), vec: vec(1, sum()), x: sum() }),
    { name: 'pose-one' },
  );
  const e = watched()
    .entries()
    .find((w) => w.mix === (m as unknown));
  if (e === undefined) throw new Error('not watched');
  m.cue({
    patch: patch<string, One>(1000, () => ({ custom: [1], bare: [2], vec: [3], x: 4 }), {
      writes: ['custom', 'bare', 'vec', 'x'],
    }),
    subjects: ['s'],
  });
  const values: (Record<string, number> | undefined)[] = [];
  const watchers = [
    e.watch((f) => values.push(sampleOf(e, f, 's')?.values), { picked: { subject: 's' } }),
    e.watch(
      (f) => {
        const pulled = f.pulled.map(({ arrays: _, ...pull }) => pull);
        values.push(sampleOf(e, { ...f, pulled }, 's')?.values);
      },
      { picked: { subject: 's' } },
    ),
  ];
  const column = () => new Float64Array(1);
  const reads = [
    () => m.pull(['s'], { custom: column(), bare: column(), vec: column(), x: column() }),
    () => m.probe('s'),
    () => m.probe('other'),
  ];
  m.sync(0);
  reads.forEach((read, i) => {
    read();
    m.sync(i + 1);
  });
  expect(values).toHaveLength(6);
  for (const v of values) expect(v).toEqual({ 'custom[0]': 1, 'bare[0]': 2, 'vec[0]': 3, x: 4 });
  for (const stop of watchers) stop();
  m.close();
});

it('plots numeric fields inside named map entries', () => {
  expect(flatten(new Map([['home', { x: 2, y: 3 }]]), {}, 'landmarks')).toEqual({
    'landmarks.home.x': 2,
    'landmarks.home.y': 3,
  });
});

it('distinguishes primitive map keys from string keys', () => {
  const map = new Map<unknown, number>([
    [12, 0.5],
    ['12', 1],
    [12n, 2],
    [true, 3],
    [Symbol('sensor'), 4],
    [{}, 5],
  ]);
  expect(flatten(map, {}, 'sensor')).toEqual({
    'sensor[12]': 0.5,
    'sensor.12': 1,
    'sensor[12n]': 2,
    'sensor[true]': 3,
    'sensor[Symbol("sensor")]': 4,
  });
});
