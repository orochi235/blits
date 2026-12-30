## A hard-edged ball can drop a subject at the supplied radius
- where: src/engine/mix/signals/around.ts:163 (around)
- scenario: Plot a subject at (1, 1, 1) on three axes and center a ball at (0, 0, 0) with radius `Math.sqrt(3)` and the documented hard-edge easing `{ steps: 1, jump: 'start' }`. The supplied radius is the subject's distance, so the inclusive edge should weigh 1. The squared distance is 3 and squaring the rounded radius gives 2.9999999999999996, so the weight returns 0. The automatic spatial bound also rejects the subject using the squared comparison.
- evidence: read
- severity: low
- fix: src/values/geometry/grid.ts
- size: function
- cause: squared comparison rejects rounded boundary radii
- confidence: sure

## A blend counts an unprobed lane fill as a selector sample
- where: src/engine/mix/signals/blend.ts:247 (blended)
- scenario: Warm a lane-compatible blend over 16 subjects with a selector that uses `setting.dt`. At 32 ms probe all subjects. At 48 ms probe 15 subjects so the busy lanes also fill the sixteenth, but skip probing that subject. At 64 ms probe it again. The selector counts from its speculative fill at 48 ms and receives 16 ms. Under the lane sampling decision it should count from its last probe at 32 ms and receive 32 ms, as on the general path.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: design
- cause: selector cache timestamps double as confirmed sample times
- confidence: sure

## A follower can freeze when playback resumes forward below an earlier wake
- where: src/engine/mix/signals/follow.ts:37 (gapOf)
- scenario: In a mix without history, weight a long-running patch with a slew over a level. With the follower settled at 0, pause the mix at 1000 ms and read `inert` so the next move stamps a wake near 1000 ms. Run backward to 500 ms and probe there. Set the level to 1, turn the mix forward and keep probing. Every gap is zero until the mix passes the old wake time, so the follower stays at 0 for roughly half a second of forward playback. It should start rising as soon as time advances past the 500 ms sample.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/signals.ts, src/engine/mix/move.ts
- size: design
- cause: future wake timestamp survives clock reversal
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/follow.ts
src/engine/mix/signals/reading.ts

<!-- done: 3 findings, files read: 4 -->
