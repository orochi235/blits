## A custom easing reports the same speed in either direction at a corner
- where: src/values/motion/easing/easing.ts:166 (slopeAt)
- scenario: Use the continuous easing `u => u < 0.5 ? u / 2 : 0.25 + 1.5 * (u - 0.5)` in a 1 second tween from 0 to 100. At 500 ms the handle reports about 100 units/s in either direction. The outgoing local speed is 150 going forward and 50 going backward, as it is for the equivalent `linear` easing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: centered difference ignores direction for functions
- confidence: sure

## A tween reports zero velocity when it runs backward from its landing
- where: src/values/motion/easing/tweened.ts:50 (eased)
- scenario: Probe a linear tween from 0 to 100 over 1000 ms and turn its live voice backward. An explicit handle read at 1000 ms gives position 100 and velocity 0. The next backward interval is inside the tween and moves at 100 units per second of voice time. The endpoint derivative should use that interval while keeping the endpoint position.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: arrival test suppresses the derivative in both directions
- confidence: sure

## A one-pass source lookup wraps a playhead before the start into the end of the pass
- where: src/values/motion/easing/remap.ts:162 (sourceAt)
- scenario: A timeline scrubbing a one-pass cue calls `sourceAt({ window: [200, 600] }, -100, 1000)`. It gets 500, although a negative elapsed time is before the cue. The equivalent voice with `freeze: 'before'` holds source time 200. Negative wrapping belongs to a backward loop with no first pass.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unconditionally uses phase calculation for time before the first pass
- confidence: sure

## A function patch's velocity uses the wrong side of its first and last freeze boundaries when running backward
- where: src/values/motion/easing/velocity.ts:134 (fnRead)
- scenario: Turn a 1000 ms ramp with `freeze: 'both'` backward. At an explicit read of 1000 ms it gives velocity 0 even though it is moving into the ramp. At a read of 0 ms it gives the ramp's nonzero velocity even though it is moving into the held first frame. The same end error affects a remapped ramp at the end of its last pass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: terminal speed check assumes forward travel
- confidence: sure

## A backward loop seam reads a function patch's derivative from the next pass
- where: src/values/motion/easing/velocity.ts:139 (fnRead)
- scenario: Loop a 1000 ms function patch with `x = 100 * phase ** 2` and velocity `200 * phase`. At voice time 1000 ms while running backward, the read invokes the velocity callback at phase 0 and returns 0. The clock goes into the end of the previous pass, where its local velocity is 200. An identity remap gives the same error because the previous-pass phase is used only for the remap slope.
- evidence: read
- severity: medium
- fix: src/engine/voice/sample-setting.ts
- size: function
- cause: velocity callback gets the sampled frame's phase and pass instead of the outgoing pass
- confidence: sure

## Replacing a tween before its first probe loses its starting velocity
- where: src/values/motion/easing/velocity.ts:67 (readOf)
- scenario: Cue a tagged linear tween from 0 to 100 over 1000 ms and immediately cue a spring with `replaces` for that tag and subject. The handoff returns the tween's stored initial velocity of zero. Probing the tween once at the same time before the replacement instead lends 100 units/s. Both call orders should lend the derivative of the first tween stretch at its start.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unframed motion handoff returns stored initial axes instead of evaluating the law
- confidence: sure

## A stepped owner treats an immediate backward jump as a hold
- where: src/values/motion/easing/remap.ts:142 (childStands)
- scenario: Give an owner a 0–1000 ms window with `steps: 2`, seek it to 1000 ms, turn it backward, and cue a child at source time 1000. The owner reads 1000 at that instant and 500 immediately after. The step's zero slope makes the owner appear stationary to the start check, so the child can start on a boundary the owner is already leaving. A child at the boundary of the equivalent continuous clock stays pending.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: zero local slope is treated as a hold even at a jump in the direction of travel
- confidence: sure

## A vertical custom easing can force a large wrong-way bend into a retarget
- where: src/values/motion/easing/easing.ts:147 (startSlope)
- scenario: Retarget a stationary value from 0 to 100 with a `from: 'current'` keyframe easing `u => 0.01 * Math.sqrt(u) + 0.99 * u`. The easing rises throughout and has a vertical start. Its first sample is below the threshold for checking a vertical start, so blits estimates a finite slope of about 317. The retarget bend then pushes the value thousands of units below 0 in the first half instead of leaving the rising easing unbent.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: absolute sample threshold hides vertical starts with a small coefficient
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts

<!-- done: 8 findings, files read: 5 -->
