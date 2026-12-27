## A backward remapped voice reports zero velocity as it leaves its final endpoint
- where: src/values/motion/easing/velocity.ts:134 (fnRead)
- scenario: Cue a 1000 ms function patch with a linear position and constant velocity callback, a remap with window [0, 1000], and a negative rate. At its initial endpoint (voice time 1000 ms) the position immediately proceeds into the pass, but the handle reports zero velocity and a same-frame replacement inherits no motion.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the end hold test is inclusive regardless of travel direction
- confidence: sure

## Same-frame replacements miss a linear tween's starting velocity
- where: src/values/motion/easing/velocity.ts:69 (readOf)
- scenario: Cue a tagged 1000 ms linear tween from 0 to 100, then cue a glide that replaces the tag before the first probe. The unframed path lends the first segment's stored v0, which is zero for a tween. Probing first and then replacing at the same clock time lends 100 units/s because the read evaluates the easing slope.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the unframed motion path returns stored initial conditions instead of sampling the law
- confidence: sure

## A tween read backward at its endpoint loses the incoming slope
- where: src/values/motion/easing/tweened.ts:50 (eased)
- scenario: Run a 1000 ms linear tween from 0 to 100 through its endpoint and set its handle rate to -1. At voice time 1000 ms the read gives velocity 0, even though it is departing into the segment whose read at 999 ms gives 100 units/s of voice time. The handle already selects the backward side at interior corners.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the final slope gate ignores the direction of travel
- confidence: sure

## Function easings ignore travel direction when measuring a corner
- where: src/values/motion/easing/easing.ts:176 (slopeAt)
- scenario: Use a 1000 ms tween from 0 to 100 with easing u => Math.max(0, 2 * u - 1). At 500 ms the handle reports 100 units/s in either direction because the difference straddles the corner. The departing slope gives 200 units/s forward and 0 backward, as it does for the equivalent linear-point easing. With the same function on an owner's remap, reversing at 500 ms also makes childStands report motion as the child clock enters the hold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the numerical derivative samples both sides regardless of direction
- confidence: sure

## A zero-length remap with a nonempty window holds its start indefinitely
- where: src/values/motion/easing/remap.ts:34 (remapFor)
- scenario: Cue a finite function patch with remap window [200, 600] and length 0 to traverse that window immediately. The remap accepts the two different source endpoints, but the engine treats its zero duration as endless and phaseOf always returns 0. The voice keeps reading 200 ms and never completes its pass. The configuration should either take the voice to 600 ms immediately or be refused if zero length is reserved for stationary windows.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a moving remap accepts the duration sentinel for an unbounded, unphased patch
- confidence: sure

## At a backward loop seam, a remapped velocity read mixes two passes
- where: src/values/motion/easing/velocity.ts:158 (fnRead)
- scenario: Loop a 1000 ms function patch with x = 100 × phase² and velocity x = 200 × phase under a straight remap of [0, 1000]. Read at 1000 ms while running backward. fnRead selects the preceding pass's end for the remap's slope, but calls the patch's velocity at phase 0 in the next pass. It reports zero instead of the 200 units/s of voice time on the side playback enters, after excluding the seam's position jump.
- evidence: read
- severity: medium
- fix: src/engine/voice/sample-setting.ts
- size: function
- cause: the departure-side phase is applied to the remap derivative only
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts

<!-- done: 6 findings, files read: 5 -->
