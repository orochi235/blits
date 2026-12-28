## Owner remaps can accept a backward turn between validation samples
- where: src/values/motion/easing/remap.ts:63 (sampledForward)
- scenario: Use a 1000 ms owner remap over [0, 1000] with a custom linear-by-parts curve interpolating through phase/output pairs [0, 0], [0.5002, 0.502], [0.501, 0.5005], [1, 1]. The validation samples rise across the whole pass, including from 0.5 to 257/512. The children's clock still runs backward from 502 to 500.5 ms inside that gap, and the inverse used to place children assumes it can find a single crossing by bisection.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: sampled monotonicity check for arbitrary callbacks
- confidence: sure

## Quaternion velocity borrows the wrong orientation at a backward loop seam
- where: src/values/motion/easing/velocity.ts:256 (velocityUnder)
- scenario: Loop a tagged 1000 ms function patch that rotates about z from identity to 180 degrees at constant angular speed. Read the tag while running backward at elapsed 1000 ms. The displayed quaternion is [0, 0, 0, 1] and the velocity callback supplies the previous pass endpoint's rate [0, 0, 0, -π/2]. Converting that rate at the displayed quaternion yields zero angular speed, so both a tag query and a replacement lose the spin. The endpoint quaternion [0, 0, 1, 0] is the basis of the sampled rate and gives angular speed π before applying the backward clock direction.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: displayed value and directional derivative use different passes
- confidence: sure

## A backward read at a remap jump evaluates velocity on the wrong side
- where: src/values/motion/easing/velocity.ts:194 (fnRead)
- scenario: Cue a 1000 ms patch with x = 100 × phase² and velocity x = 200 × phase, and remap it with `{ linear: [0, [0.25, 0.5], [0.75, 0.5], 1] }` over [0, 1000]. At elapsed 500 ms going backward, the displayed value correctly uses source phase 0.75. The derivative should use source phase 0.25 on the side the clock enters. The code uses the backward remap slope of 0.5 with the forward-side patch velocity of 150, returning 75 instead of 25.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/remap.ts
- size: function
- cause: one-sided remap slope is paired with the displayed source phase
- confidence: sure

## A backward square wave disagrees between CPU and GPU at its midpoint
- where: src/values/motion/easing/wave.ts:84 (cycleAt)
- scenario: Cue a 1000 ms square wave with cycles -1, phase 0.1 and depth 1. At elapsed 600 ms the CPU wraps travel to 0.4 and adds 0.1, putting the cycle at 0.5 and returning -1. The GPU's f32 calculation puts the same cycle at 0.4999999701976776 and returns +1. The GPU's initial-phase guard accepts 0.1 because its f32 representation stays in the first half. A read at the ordinary midpoint thus gives opposite peaks.
- evidence: read
- severity: medium
- fix: src/gpu/runners/wave.ts
- size: function
- cause: discontinuity test uses independently rounded phase arithmetic
- confidence: sure

## Files read

src/values/motion/easing/remap.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 4 findings, files read: 3 -->
