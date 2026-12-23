## A motion cued on a rest-free numeric channel inherits the previous kit's angle arithmetic
- where: src/engine/voice/cue.ts:308 (motionChannel)
- scenario: Cue a numeric tween from 350 to 10 on an angle channel, retire its voice, then cue that patch on an optional numeric channel using last<number>(). Read a fresh subject in the second mix. Its channel has no rest, space or turns, so both validation and application skip the channel. The tween takes the angle's short route through 360 instead of interpolating linearly through 180.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: function
- cause: rest-free channel skips arithmetic configuration
- confidence: sure

## A second cue can change the arithmetic of a playing motion before its first sample
- where: src/engine/voice/cue.ts:317 (motionChannel)
- scenario: Cue a four-axis glide with a chromatic starting color and a nonzero chromatic velocity on color(), then cue the same glide on ink() before either mix samples a subject. Validation checks compatibility only while iterating existing subject runs. There are none yet, so the second cue overwrites the motion's shared space and the first mix integrates the glide in LCh instead of OKLab.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: function
- cause: compatibility checks existing runs but skips active unsampled cues
- confidence: sure

## Files read

src/engine/voice/cue.ts
src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 2 findings, files read: 3 -->
