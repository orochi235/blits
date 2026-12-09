import { describe, expectTypeOf, it } from 'vitest';
import type { Motion } from '../../../src/types/motion.js';
import type { Easing } from '../../../src/types/patch.js';
import { glide, spring, tween } from '../../../src/values/motion/motion.js';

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
