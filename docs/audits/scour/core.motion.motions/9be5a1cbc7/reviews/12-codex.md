## A drift prepared before cue can lose rotation velocity
- where: src/values/motion/motions.ts:310 (moving)
- scenario: Prepare a zero-stiffness, zero-damping spring for a quaternion subject with an identity start, a quaternion derivative of magnitude 0.075, and settle 0.1. Queue a timed push before cue to prepare its initial run. The line-law initialization zeros the derivative. Cue it on a quaternion channel and sample before the push. It stands still, while cueing first would preserve the derivative and evaluate an angular speed of 0.15, above settle. Applying the channel after preparation should preserve the same motion.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: initial velocity is irreversibly filtered before channel arithmetic is known
- confidence: sure

## Reusing a patch across short-lived mixes retains every old owner registration
- where: src/values/motion/motions.ts:599 (playOn)
- scenario: Keep a stock tween patch for repeatedly opened views, cue it on a new mix for each view, and drop each old mix. Let the patch play without calling its set or to methods. Each cue adds an owner entry that teardown never removes. The weak reference lets the mix go, but the patch still retains every owner wrapper and scans them on later cues. Registrations should stay bounded by the mixes that still play the patch.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts
- size: function
- cause: stale player registrations are only swept on motion writes
- confidence: sure

## An ordinary projection starts a motion in the live patch
- where: src/values/motion/motions.ts:370 (slot)
- scenario: Sync a mix with a linear tween, then call `mix.project(50).probe(subject)` for a subject the live mix has never probed or changed. The forward copy shares the motion patch and takes the ordinary `MotionPatch.at` path. It calls `slot` before the non-live sample, so the live patch's `read(subject, 50)` now returns a value. The projection should use a temporary first run and leave the live subject uninitialized.
- evidence: read
- severity: medium
- fix: src/values/motion/motion.ts
- size: function
- cause: projection enters the shared slot allocator before checking whether the read is live
- confidence: sure

## A cached GPU first stretch keeps its old angle target after recuing on a line
- where: src/values/motion/motions.ts:391 (firstRun)
- scenario: Render a linear tween from 350 to 10 on a 360-degree GPU angle channel without probing its subject on the CPU. Its cached first stretch aims at 370. Fade out the voice and let it retire, then cue the same patch on a numeric sum channel and probe the same subject halfway through. There is no numbered run to prevent the cue, and the null turns skip reaiming the cached stretch. The result is 360 instead of 180.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the first-run cache stores a destructively unwrapped target across channel changes
- confidence: sure

## A historical projection can give a dependent patch a future motion value
- where: src/values/motion/motions.ts:798 (read)
- scenario: Use one motion on x and another voice that reads the motion patch at the callback's elapsed time to write y. With history, probe both at 50 ms, then at 100 ms book a set on x for voice time 40 ms and probe again. Project the recorded 50 ms frame. The x sample excludes the later write using the history cut, but the direct read for y sees the committed 40 ms stretch and includes it. Both channels should use the motion as it stood at the recorded frame.
- evidence: read
- severity: medium
- fix: src/engine/history/then.ts
- size: function
- cause: direct motion reads ignore the active history cut
- confidence: sure

## Retiring the last-cued voice loses the clock of a surviving voice on another mix
- where: src/values/motion/motions.ts:333 (frame)
- scenario: Cue the same numeric motion patch on two mixes, probe a subject in the first, then fade out the second mix's voice and let it retire. The patch still contributes on the first mix, but its default `read(subject)` returns undefined. An untimed change also loses the surviving voice's frame and waits to be stamped on the next sample. Retirement clears the patch's owner and looks for a replacement only on the second mix.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/voice/stagger/strays.ts
- size: design
- cause: the patch tracks players across mixes but reassigns its clock within one mix
- confidence: sure

## Files read

src/values/motion/motions.ts

<!-- done: 6 findings, files read: 1 -->
