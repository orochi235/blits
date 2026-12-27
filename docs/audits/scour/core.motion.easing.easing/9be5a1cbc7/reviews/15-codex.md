## Custom easings lend an average of the two speeds at a corner
- where: src/values/motion/easing/easing.ts:176 (slopeAt)
- scenario: Tween from 0 to 100 over 1 second using the custom easing `u => Math.max(0, 2 * u - 1)`. At 500 ms a handle read lends 100 units/s in either direction. Leaving that corner forward should lend 200 units/s and leaving backward should lend zero, as the equivalent points easing does.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: centered difference ignores travel direction
- confidence: sure

## A backward tween reads zero velocity at its landing edge
- where: src/values/motion/easing/tweened.ts:50 (eased)
- scenario: Read a live tween from 0 to 100 over 1 second with linear easing at its 1000 ms landing, with the handle running backward. The value is 100 and the velocity is zero, even though the next instant runs into the tween at 100 units/s of voice time.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: completion guard always chooses the forward side
- confidence: sure

## A backward remapped function voice reads zero speed at the end of its last pass
- where: src/values/motion/easing/velocity.ts:134 (fnRead)
- scenario: Read a function ramp with a straight 1000 ms remap and a constant supplied velocity of 100 units/s at voice time 1000 ms while its handle runs backward. The elapsed time is already in range but the end guard suppresses the velocity. The clock runs back into the pass at this edge, where the ramp lends 100 units/s of voice time.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: end-of-pass freeze check ignores direction at equality
- confidence: sure

## A reverse loop seam evaluates the velocity callback at the opposite end of the pass
- where: src/values/motion/easing/velocity.ts:139 (fnRead)
- scenario: Loop a function patch that returns `phase ** 2` and supplies `2 * phase` units/s on a straight 1-second remap. At an interior pass seam while running backward, the remap derivative uses phase 1 but the patch's derivative is asked at phase 0. It lends zero as the clock goes back into a stretch with a speed of 2 units/s of voice time. The value can still be sampled at the seam's actual phase.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: backward seam handling only changes the remap derivative
- confidence: sure

## An owner can report that it reaches a step before its clock takes that step
- where: src/values/motion/easing/remap.ts:123 (ownTime)
- scenario: Give an owner a 100 ms window from 0 to 100 and `curve: { steps: 3 }`. Put a child start at source time `(1 / 3) * 100`. The forward inverse finds phase `1 / 3` and converts it to 33.33333333333333 ms. At that owner time, dividing by 100 gives 0.33333333333333326, below the step, so the child's clock still reads zero. The reported forward crossing should land at the first owner time that actually reaches the step.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: inverse brackets phase before rounding back to owner time
- confidence: sure

## A projected replacement motion read misses retargets already applied to its visible pose
- where: src/values/motion/easing/velocity.ts:53 (readOf)
- scenario: Project ahead across a scheduled spring replacement that takes a velocity from the outgoing voice, and across a later recorded timed retarget of that spring. A callback in the projection that reads the replacement handle gets the spring's initial stretch and its old goal. Sampling that same replacement for the mix goes through `sampleThen`, which applies the due changes from `reading.ahead` before evaluating it.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: projected read evaluates a freshly constructed initial segment
- confidence: likely

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts

<!-- done: 6 findings, files read: 5 -->
