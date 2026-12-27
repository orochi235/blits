## Function easings average the two sides of a corner regardless of playback direction
- where: src/values/motion/easing/easing.ts:176 (slopeAt)
- scenario: Use the custom easing `u => u < 0.5 ? u / 2 : 0.25 + 1.5 * (u - 0.5)` on a tween or remap. Reading exactly halfway gives slope 1 in both directions. The active straight segment has slope 1.5 going forward and 0.5 going backward, just as it does when authored with equivalent linear points.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: centered difference across the corner
- confidence: sure

## A backward remapped voice reports zero velocity at the start of its return pass
- where: src/values/motion/easing/velocity.ts:134 (fnRead)
- scenario: Cue the 1000 ms linear function patch from the velocity tests with `remap: {}` and `rate: -1`. At voice time 1000 the value is 100 and the next frame down the pass has a smaller value. The read reports velocity 0 instead of 100 units per second of voice time because the end is treated as a hold even when playback heads into the pass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: direction-independent end hold
- confidence: sure

## A replacement cued before the first probe loses a linear tween's starting speed
- where: src/values/motion/easing/velocity.ts:69 (readOf)
- scenario: At one mix time cue a tagged linear tween from 0 to 100 over 1000 ms and then cue a spring that replaces that tag for the same subject. Before the first probe, the handoff reads the tween's stored starting velocity of 0. The tween actually starts at 100 units per second, which the same replacement would pick up after a probe at the same time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: handoff uses the stored initial vector instead of evaluating the motion law
- confidence: sure

## A backward loop seam samples the function patch's velocity from the wrong pass
- where: src/values/motion/easing/velocity.ts:158 (fnRead)
- scenario: Loop a 1000 ms function patch with `x = 100 * phase * phase` and `velocity: phase => ({ x: 200 * phase })`, with `remap: {}`. Read at elapsed 1000 while running backward. The seam value comes from phase 0, but the motion on the side it runs into has velocity 200 at phase 1. The code switches the remap's derivative to phase 1 but evaluates the patch's velocity at phase 0 and returns 0.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seam adjustment applies to the remap derivative only
- confidence: sure

## A tween run backward from its exact end reads as stationary for that frame
- where: src/values/motion/easing/tweened.ts:50 (eased)
- scenario: A linear 1000 ms tween goes from 0 to 100. Set the voice's rate to -1 at elapsed 1000 and read it there. It reads velocity 0 at the end and 100 units per second of voice time just inside the stretch, even though at the end it is heading into that same stretch.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: end-of-stretch velocity guard ignores backward travel
- confidence: sure

## A jump in a custom remap reports a large velocity on a stationary plateau
- where: src/values/motion/easing/easing.ts:178 (slopeAt)
- scenario: Use `u => u === 1 ? 1 : u >= 0.5 ? 0.5 : 0` as a remap on a 1000 ms linear function patch. At elapsed 500 it has jumped to the middle of the window and stands there. The centered difference includes the half-window jump, so the velocity read is 2500 times the source velocity instead of zero. The equivalent `{ steps: 2 }` reports zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: finite difference counts a discontinuity as movement
- confidence: sure

## A pending tagged voice can make an otherwise unambiguous velocity query throw
- where: src/values/motion/easing/velocity.ts:268 (channelUnder)
- scenario: Play a tagged spring on x and cue a second spring on y with the same tag and a start one second ahead. After probing the first spring, ask `mix.velocity(subject, { tag })` before the second starts. The y voice cannot lend yet, but inference sees both declarations and throws. An explicit x query returns the only velocity available.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: channel inference uses declared writes before checking whether the subject is playing
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts

<!-- done: 7 findings, files read: 5 -->
