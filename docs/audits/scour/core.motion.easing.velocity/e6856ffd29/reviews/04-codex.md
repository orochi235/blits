## A backward velocity read uses the wrong side of an interior remap jump
- where: src/values/motion/easing/velocity.ts:194 (fnRead)
- scenario: Remap a 1000 ms function patch with position `100 * phase ** 2` and velocity `200 * phase` through a linear easing with stops `[0, [0.25, 0.5], [0.75, 0.5], 1]`. Read it at 500 ms going backward. The remap takes the slope of the left segment, 0.5, but calls the velocity at source phase 0.75, yielding 75 units/s of voice time. The clock leaves the jump along the segment starting at source phase 0.25, which yields 25 units/s once the jump is excluded.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts, src/values/motion/easing/remap.ts
- size: function
- cause: the departing source phase is selected only at loop seams
- confidence: sure

## A finished staggered subject lends velocity while its last pose is held
- where: src/values/motion/easing/velocity.ts:165 (fnRead)
- scenario: Cue a 1000 ms function patch with `at(u) => ({ x: 100 * u })` and a velocity callback returning `{ x: 100 }`. Stagger two named subjects by 0 and 500 ms and leave remap and freeze unset. At 1100 ms the first subject has finished and its phase stays at 1 while the second subject still plays. The first subject's handle and tag still report 100 units/s, which a replacement inherits from a stationary pose. The same cue with an identity remap reports zero there.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the final-pass velocity guard requires a remap or explicit freeze
- confidence: sure

## Omitting velocity on a channel named __proto__ throws
- where: src/values/motion/easing/velocity.ts:200 (fnRead)
- scenario: Cue a patch on numeric channels `__proto__` and `x` with `__proto__` first in writes, using a computed own key `{ ['__proto__']: 10, x: 20 }` for its sample and kit. Let the velocity callback return only `{ x: 1 }`. After probing, the handle reads Object.prototype from the velocity result via the inherited accessor and attempts to call `.map` on it. An omitted velocity is allowed and should produce undefined for that channel.
- evidence: read
- severity: low
- fix:
- size: line
- cause: velocity lookup treats inherited properties as supplied axes
- confidence: sure

## Files read

src/values/motion/easing/remap.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 3 findings, files read: 3 -->
