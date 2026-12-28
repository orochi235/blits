## A backward remap jump takes its velocity at the wrong source time
- where: src/values/motion/easing/velocity.ts:194 (fnRead)
- scenario: Play a 1000 ms function patch with x = phase² and velocity x = 2 × phase backward through a 1000 ms remap with `curve: { linear: [0, [0.25, 0.5], [0.75, 0.5], 1] }`. At voice time 500 ms the displayed phase is 0.75, but the clock leaves the jump on the segment ending at phase 0.25. The read correctly uses that segment's slope of 0.5 but multiplies it by the derivative at 0.75, giving 0.75 instead of 0.25 units per second of voice time.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/remap.ts
- size: function
- cause: the velocity callback switches sides only at loop seams
- confidence: sure

## Backward loop seams convert quaternion rates using the wrong pose
- where: src/values/motion/easing/velocity.ts:256 (velocityUnder)
- scenario: Cue a tagged, backward-looping 1000 ms function patch on a quaternion channel with q(u) = [sin(πu), 0, 0, cos(πu)] and its analytic velocity. At a seam the displayed quaternion is [0, 0, 0, 1] while the rate is sampled at the previous pass's equivalent quaternion [0, 0, 0, -1]. The conversion to angular velocity combines the displayed quaternion with the previous pass's derivative, reversing the sign of the angular velocity lent to a replacement or reported by the tagged query.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: quaternion conversion mixes samples from opposite sides of the seam
- confidence: sure

## A sampled wave copy can play a different plan on the CPU and GPU
- where: src/values/motion/easing/wave.ts:182 (at)
- scenario: Make a square wave with depth `{ x: 1 }` and spread it into a copy whose own `wave` has depth `{ x: 2 }`, with that mutable field typed as `NonNullable<typeof original.wave>`. Sample the copy once to snapshot its options, then assign `copy.wave = original.wave!`. CPU sampling now returns 1 at phase 0 because it bypasses the cache when `wave` is the original options object. Cue the same copy on the GPU and its packer still gets the cached depth 2. The snapshot should govern both paths.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the original-options shortcut bypasses the copy's cached plan
- confidence: sure

## Files read

src/values/motion/easing/remap.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 3 findings, files read: 3 -->
