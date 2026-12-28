## Direct motion reads let easing callbacks mutate the mix
- where: src/values/motion/motions.ts:798 (read)
- scenario: Cue a tween with a custom easing, probe its subject, then call the patch's public `read(subject, 50)` directly. Have the easing call `mix.rate = 0` at that progress. The direct read evaluates the callback without entering the mix's read scope, so the write succeeds. The same callback under a mix probe is refused. The callback restriction should apply in both reads.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts, src/values/motion/laws/stretch.ts
- size: design
- cause: direct evaluation bypasses the mix read guard
- confidence: sure

## The last cue hides the clock of subjects reached only by an earlier voice
- where: src/values/motion/motions.ts:333 (frame)
- scenario: Cue one linear tween on two voices with disjoint named subjects, then sync and probe a subject of the first voice. `tween.read(firstSubject)` returns undefined even though that subject has a current frame and an explicit-time read succeeds. The patch asks only the last voice, which does not reach that subject. An untimed retarget likewise misses the existing frame and waits for the next read to stamp its time.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts, src/values/motion/laws/stretch.ts, src/values/motion/laws/changes.ts
- size: design
- cause: one patch-wide clock used for all subjects
- confidence: sure

## A GPU-prepared angle tween keeps its wrapped target when re-cued on a straight channel
- where: src/values/motion/motions.ts:391 (firstRun)
- scenario: Register a subject on a GPU mix with an angle channel and dispatch a linear tween from 350 to 10. Fade the voice out without probing, dropping, or unregistering the subject, so only its GPU-prepared first stretch exists. Cue the same patch on a straight numeric channel and probe halfway through. The cached target is still 370, so the straight tween gives 360 instead of 180. The null-turn path returns the shortened cache unchanged.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: first-stretch cache overwrites the authored target
- confidence: sure

## A pre-cue change can stop a quaternion drift at the wrong speed
- where: src/values/motion/motions.ts:310 (moving)
- scenario: Build a quaternion spring at identity with zero stiffness and damping, settle 0.75, and initial quaternion rate [0.5, 0, 0, 0]. Schedule a push for voice time 1000 before cueing it on `quat()`. The push creates the initial run while the patch has straight axes, so it zeros the initial rate. After cueing, the rotation stays still until the push. A fresh run created after cueing would keep the initial rate and rotate at 1 radian per second, above the settle threshold.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: early initialization irreversibly settles velocity before channel binding
- confidence: sure

## Files read

src/values/motion/motions.ts

<!-- done: 4 findings, files read: 1 -->
