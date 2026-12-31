import { createHistory as tape } from '@weasel-js/history';
import { expect, it } from 'vitest';
import { kit, last, sum, vec } from '../../../src/engine/fold/channels.js';
import { mix } from '../../../src/engine/mix/mixer.js';
import type { Channel, Resting, Setting } from '../../../src/types.js';
import { multiply, screen } from '../../../src/values/color/blend-modes.js';
import { color, ink, oklab, toHex } from '../../../src/values/color/color.js';
import { overlay } from '../../../src/values/color/stack-rules.js';
import { affine } from '../../../src/values/geometry/affine.js';
import { motionOf, spring, tween } from '../../../src/values/motion/motion.js';
import { patch } from '../../../src/values/motion/patch.js';

interface Pose {
  tint: number[];
}
interface Part {
  id: string;
}
const WHITE = oklab(0xffffff);
const RED = oklab(0xff0000);
const NONE = [0, 0, 0, 0];
const holds = (tint: number[]) => patch<Part, Pose>(1000, () => ({ tint }), { writes: ['tint'] });
/** Runs back past its start over the first half of its way, furthest at a quarter, by an eighth. */
const under = (u: number) => u * (2 * u - 1);

const CHANNELS: Record<string, () => Channel<number[]>> = {
  'color()': () => color(),
  'color(last())': () => color(last()),
  'ink()': () => ink(),
  'ink(last())': () => ink(last()),
  'color(multiply())': () => color(multiply()),
  'ink(screen())': () => ink(screen()),
};
const LANES = [false, true];

it.each(
  Object.entries(CHANNELS).flatMap(([name, make]) => LANES.map((lanes) => ({ name, make, lanes }))),
)(
  'contributes nothing while a tween on $name is short of coverage, lanes $lanes',
  ({ make, lanes }) => {
    const m = mix<Part, Pose>(kit<Pose>({ tint: make() as Resting<number[]> }), {
      lanes,
      history: { ms: 5000, tape },
    });
    const parts = ['a', 'b', 'c'].map((id) => ({ id }));
    const t = tween<Part, Pose, number[]>('tint', { from: NONE, to: RED, ms: 1000, ease: under });
    m.cue({ patch: t, subjects: parts });
    const alone = make();
    const shows = (at: number) => {
      for (const p of parts) {
        const pose = m.probe(p).tint;
        const key = alone.lerp(NONE, RED, under(at / 1000));
        const want = alone.scale ? alone.merge(alone.rest as number[], key) : key;
        for (const [i, x] of want.entries()) expect(pose[i], `at ${at} [${i}]`).toBeCloseTo(x, 9);
        expect(toHex(pose, 0x808080)).toBe(toHex(want, 0x808080));
      }
    };
    m.sync(0);
    for (const p of parts) m.probe(p);
    for (const at of [100, 250, 400, 700, 900]) {
      m.sync(at);
      shows(at);
    }
    m.seek(250);
    shows(250);
    expect(t.read(parts[0] as Part)?.value[3]).toBeCloseTo(-0.125, 9);
    m.seek(700);
    shows(700);
    m.seek(300);
    shows(300);
    const ahead = m.project(400).probe(parts[0] as Part).tint;
    expect(toHex(ahead, 0x808080)).toBe(0x808080);
    m.close();
  },
);

it.each(LANES)('leaves the voice under an undershooting tween alone, lanes %s', (lanes) => {
  for (const make of [() => color(), () => ink()]) {
    const m = mix<Part, Pose>(kit<Pose>({ tint: make() as Resting<number[]> }), { lanes });
    const a = { id: 'a' };
    m.cue({ patch: holds(WHITE), loop: true });
    m.cue({
      patch: tween<Part, Pose, number[]>('tint', {
        from: NONE,
        to: WHITE,
        ms: 1000,
        ease: () => -1,
      }),
    });
    m.sync(0);
    m.probe(a);
    for (const t of [300, 500, 600]) {
      m.sync(t);
      expect(toHex(m.probe(a).tint)).toBe(0xffffff);
    }
    m.close();
  }
});

it.each(LANES)('shows the backdrop where a spring lands on a blend tag, lanes %s', (lanes) => {
  for (const make of [
    () => ink(last()),
    () => color(last()),
    () => color(),
    () => color(multiply()),
  ]) {
    const m = mix<Part, Pose>(kit<Pose>({ tint: make() as Resting<number[]> }), { lanes });
    const a = { id: 'a' };
    m.cue({
      patch: spring<Part, Pose, number[]>('tint', {
        from: [1, 0, 0, 1],
        to: [1, 0, 0, 1],
        velocity: [-2, 0, 0, -2],
        stiffness: 0,
        damping: 0,
      }),
    });
    m.sync(0);
    m.probe(a);
    for (const t of [1000, 1500]) {
      m.sync(t);
      expect(toHex(m.probe(a).tint, 0x808080)).toBe(0x808080);
    }
    m.close();
  }
});

it.each(LANES)('covers color and ink members packed in a vec, lanes %s', (lanes) => {
  const m = mix<Part, Pose>(kit<Pose>({ tint: vec([sum(), color(), ink()]) }), { lanes });
  const a = { id: 'a' };
  const wide = ink().scale?.(RED, 1) as number[];
  m.cue({
    patch: tween<Part, Pose, number[]>('tint', {
      from: new Array<number>(10).fill(0),
      to: [8, ...RED, ...wide],
      ms: 1000,
      ease: under,
    }),
  });
  m.sync(0);
  m.probe(a);
  m.sync(250);
  expect(m.probe(a).tint).toEqual([-1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  m.sync(1000);
  expect(m.probe(a).tint).toEqual([8, ...RED, ...wide]);
  m.close();
});

it.each(LANES)('keeps a folded layer a motion rests on, lanes %s', (lanes) => {
  const layer = color(multiply()).scale?.(oklab(0x4080c0), 1) as number[];
  const other = color(multiply()).scale?.(oklab(0xc08040), 1) as number[];
  for (const make of [() => color(multiply()), () => color(overlay())]) {
    const m = mix<Part, Pose>(kit<Pose>({ tint: make() as Resting<number[]> }), { lanes });
    const a = { id: 'a' };
    const s = spring<Part, Pose, number[]>('tint', { from: layer, to: layer });
    m.cue({ patch: s });
    const shows = (pose: number[]) => {
      const alone = make();
      expect(m.probe(a).tint).toEqual(alone.merge(alone.rest as number[], pose));
    };
    m.sync(0);
    shows(layer);
    m.sync(500);
    shows(layer);
    s.to(a, other);
    m.sync(10_000);
    m.probe(a);
    m.sync(20_000);
    shows(other);
    m.close();
  }
});

it('gives what it contributes to a host that calls at itself, once cued', () => {
  const t = tween<Part, Pose, number[]>('tint', { from: NONE, to: RED, ms: 1000, ease: under });
  const a = { id: 'a' };
  const m = mix<Part, Pose>(kit<Pose>({ tint: color() }));
  m.cue({ patch: t });
  m.sync(0);
  m.probe(a);
  expect(t.at(0, a, { elapsed: 250 } as Setting<void>).tint).toEqual(NONE);
  m.close();
});

it('keeps the incoming tween velocity at the exact end when reading backward', () => {
  const a = { id: 'a' };
  const blue = oklab(0x0000ff);
  const packed = (value: number[]) => [...ink().merge([0, 0, 0, 0, 0], value), 0];
  const cases = [
    { channel: ink(last()), from: RED, to: blue },
    { channel: vec([ink(), sum()]), from: packed(RED), to: packed(blue) },
    { channel: affine(), from: [1, 0, 0, 1, 0, 0], to: [0, 1, -1, 0, 10, 0] },
  ];
  for (const { channel, from, to } of cases) {
    const m = mix<Part, Pose>(kit({ tint: channel as Resting<number[]> }));
    const t = tween<Part, Pose, number[]>('tint', { from, to, ms: 1000, ease: (u) => u });
    m.cue({ patch: t });
    m.sync(0);
    m.probe(a);
    const motion = motionOf<Part>(t);
    const forward = motion?.read(a, 1000, false)?.velocity;
    expect(Array.isArray(forward) && forward.every((axis) => axis === 0)).toBe(true);
    const back = motion?.read(a, 1000, true);
    expect(back?.value).toEqual(to);
    const velocity = back?.velocity;
    expect(Array.isArray(velocity) && velocity.some((axis) => Math.abs(axis) > 0.01)).toBe(true);
    m.close();
  }
});

it('covers signed compact samples inside packed ordered members', () => {
  const channel = vec([sum(), color(overlay({ layers: 1 }))]);
  const m = mix<Part, Pose>(kit({ tint: channel as Resting<number[]> }));
  const part = { id: 'a' };
  const t = tween<typeof part, { tint: number[] }, number[]>('tint', {
    from: Array(7).fill(0),
    to: [0, ...RED, 0, 0],
    ms: 1000,
    ease: under,
  });
  m.cue({ patch: t });
  m.sync(0);
  m.probe(part);
  expect(t.read(part, 250)?.value[4]).toBeCloseTo(-0.125);
  expect(t.at(0, part, { elapsed: 250 } as Setting<void>).tint).toEqual(Array(7).fill(0));
  m.close();
});
