import { describe, expectTypeOf, it } from 'vitest';
import type { Motion } from '../../../src/types/motion.js';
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
