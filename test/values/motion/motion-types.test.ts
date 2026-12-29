import { describe, expectTypeOf, it } from 'vitest';
import type { Motion } from '../../../src/types/motion.js';
import type { Easing, Signal } from '../../../src/types/patch.js';
import { glide, spring, tween } from '../../../src/values/motion/motion.js';
import { patch } from '../../../src/values/motion/patch.js';

interface Pose {
  x: number;
  p: readonly [number, number];
}
interface Part {
  id: string;
}

describe("a motion's types", () => {
  it('reads back numbers widened from the literals its values were typed with', () => {
    const s = spring<Part, Pose, 0 | 100>('x', { from: 0, to: 100 });
    expectTypeOf(s.read).returns.toEqualTypeOf<Motion<number> | undefined>();
    const g = glide<Part, Pose, readonly [0 | 100, 0]>('p', { from: [0, 0] });
    expectTypeOf(g.read).returns.toEqualTypeOf<Motion<readonly [number, number]> | undefined>();
    const t = tween<Part, Pose, readonly [0 | 100, 0]>('p', { from: [0, 0], to: [100, 0], ms: 1 });
    expectTypeOf(t.read).returns.toEqualTypeOf<Motion<readonly [number, number]> | undefined>();

    const subject = { id: 'panel' };
    const scalar = s.read(subject);
    if (scalar !== undefined) {
      s.set(subject, scalar.value);
      s.push(subject, scalar.velocity);
      s.to(subject, scalar.value);
    }
    const glideReading = g.read(subject);
    if (glideReading !== undefined) {
      g.set(subject, glideReading.value);
      g.push(subject, glideReading.velocity);
    }
    const tweenReading = t.read(subject);
    if (tweenReading !== undefined) {
      t.set(subject, tweenReading.value);
      t.to(subject, tweenReading.value);
    }
  });
});

describe('the channel a motion writes', () => {
  it('holds the shape the motion moves, number or one per axis', () => {
    spring<Part, Pose>('x', { from: 0, to: 100 });
    // @ts-expect-error: a scalar spring cannot write a two-axis channel.
    spring<Part, Pose>('p', { from: 0, to: 100 });
    // @ts-expect-error: nor a two-axis glide a scalar one.
    glide<Part, Pose, readonly [number, number]>('x', { from: [0, 0] });
    // @ts-expect-error: nor a scalar tween a two-axis one.
    tween<Part, Pose, number>('p', { from: 0, to: 1, ms: 100 });
    tween<Part, Pose, readonly [number, number]>('p', { from: [0, 0], to: [1, 1], ms: 100 });
  });
});

describe('an object easing', () => {
  it('is one form, never two', () => {
    const preset = { linear: [0, 1] } as const satisfies Easing;
    // @ts-expect-error: steps beside linear points would be ignored.
    const both: Easing = { ...preset, steps: 4 };
    // @ts-expect-error: a jump belongs to steps alone.
    const jumped: Easing = { bezier: [0, 0, 1, 1], jump: 'start' };
    expectTypeOf(both).toEqualTypeOf<Easing>();
    expectTypeOf(jumped).toEqualTypeOf<Easing>();
  });
});

describe("a patch's state", () => {
  it('is required where the state type has no undefined to start from', () => {
    const at = (_p: number, _s: Part, setting: { readonly state: { n: number } }) => ({
      x: setting.state.n,
    });
    patch<Part, Pose, { n: number }>(100, at, { writes: ['x'], state: () => ({ n: 0 }) });
    // @ts-expect-error: at would read a state never made.
    patch<Part, Pose, { n: number }>(100, at, { writes: ['x'] });
    patch<Part, Pose, { n: number } | undefined>(100, () => ({ x: 0 }), { writes: ['x'] });
    patch<Part, Pose>(100, () => ({ x: 0 }), { writes: ['x'] });
  });
});

describe("a function patch's velocity", () => {
  it("takes each channel's own shape", () => {
    const at = () => ({ x: 0, p: [0, 0] as const });
    patch<Part, Pose>(100, at, { writes: ['x', 'p'], velocity: () => ({ x: 1, p: [1, -1] }) });
    // @ts-expect-error: a vector for the scalar x.
    patch<Part, Pose>(100, at, { writes: ['x'], velocity: () => ({ x: [1, -1] }) });
    // @ts-expect-error: a scalar for the two-axis p.
    patch<Part, Pose>(100, at, { writes: ['p'], velocity: () => ({ p: 1 }) });
  });
});

describe("a weight signal's setting", () => {
  it("holds its voice's state, whatever the patch keeps", () => {
    expectTypeOf<Parameters<Signal<Part>>[1]['state']>().toEqualTypeOf<unknown>();
  });
});
