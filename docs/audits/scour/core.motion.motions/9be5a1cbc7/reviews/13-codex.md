## A run prepared by a duration callback can miss the angle channel's short path
- where: src/values/motion/motions.ts:409 (fresh)
- scenario: Prepare a 350° → 10° linear tween with an explicit future `to` before cueing it. Its per-subject `ms` callback cues the tween on a 360° angle channel while initializing that first run. At 50 ms of a 100 ms stretch, the tween gives 180° instead of 0°. The first target has already been aimed as a straight line when the cue installs the turn, and the cue finds no numbered run to re-aim.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: duration callback runs after channel-dependent aiming
- confidence: sure

## Released vector runs can permanently block cueing on a different motion space
- where: src/values/motion/motions.ts:238 (checkChannel)
- scenario: Play a per-subject vector spring on an optional `last<number[]>()` channel, using two axes for its first subjects. In a mix without history, drop those subjects and retire the voice. Cue the spring on an `ink()` channel for new subjects whose callbacks return four-component OKLab values. The cue rejects the old two-axis count, although the behavior decision allows changing channel arithmetic once both the runs and voices are gone.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: historical axis count survives the last run
- confidence: likely

## A patch's direct tween read uses the forward slope at a backward corner
- where: src/values/motion/motions.ts:809 (read)
- scenario: Use a 100 ms tween with a piecewise-linear easing that rises in its first half and is flat in its second half. Play its clock backward through 50 ms. At that frame, the handle read picks the incoming-time side for backward playback and returns the nonzero slope in voice units. The patch's own default-time read of that subject returns zero, because it reads the same instant with the ambient forward default.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/stretch.ts, src/engine/voice/stagger/strays.ts
- size: design
- cause: default-time read resolves time without clock direction
- confidence: sure

## Direct motion reads let easing callbacks change the mix being read
- where: src/values/motion/motions.ts:798 (read)
- scenario: Cue a tween and probe its subject to create the run. Have its custom easing call `mix.rate = 0` at an interior progress the mix has not yet sampled. Calling the patch's direct `read(subject, at)` at that progress changes the rate during the read. The same easing reached by a mix probe is refused under the callback behavior decision.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/stretch.ts, src/engine/voice/stagger/strays.ts
- size: design
- cause: direct reads omit the mix read guard
- confidence: sure

## A cue for different subjects steals the direct read clock
- where: src/values/motion/motions.ts:333 (frame)
- scenario: Cue the same scalar tween in two compatible mixes with disjoint named subject lists. Probe subject A on the first mix, then cue the other mix for B. The first mix still advances A's stretch, but `patch.read(A)` asks only B's voice and returns undefined. An untimed edit to A also misses A's actual frame and is stamped on a later read instead.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/stretch.ts, src/engine/voice/cue.ts, src/engine/voice/fade.ts, src/engine/voice/stagger/strays.ts
- size: design
- cause: a shared patch stores one latest cue as its clock
- confidence: sure

## A cached GPU first stretch keeps its angle target after a cue on a line
- where: src/values/motion/motions.ts:394 (firstRun)
- scenario: Register a subject on the GPU side of a 350° → 10° angle tween without probing it on the CPU. The cached first stretch ends at 370°. Retire that voice and cue the same patch on a straight number channel, with no numbered run to block the cue. The CPU's first probe of that subject uses the cached 370° target and gives 360 at the midpoint, where a straight 350 → 10 tween gives 180.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: first-stretch cache rewrites the target in place and cannot restore straight aiming
- confidence: likely

## Direct reads in a historical projection include changes made after the projected frame
- where: src/values/motion/motions.ts:812 (read)
- scenario: With history enabled, probe a spring at 0, advance to 200 ms, then schedule and commit a set back at voice time 50 ms. In a patch callback sampled by a projection to mix time 100 ms, call the spring's `read(subject, 100)` and use its result for a second channel. The spring's own projected output excludes the edit made at 200 ms. The direct read sees the edit in its current stretch and returns the edited result for the second channel.
- evidence: read
- severity: medium
- fix: src/engine/history/then.ts
- size: design
- cause: direct read skips the historical frame cutoff
- confidence: likely

## Reusing a static motion patch retains every retired mix's owner wrapper
- where: src/values/motion/motions.ts:598 (playOn)
- scenario: Reuse one constant spring patch for successive short-lived preview mixes. Retire each preview's voice or discard the mix, and make no retargets, sets, or pushes. Every cue adds a distinct owner wrapper. The next cue scans all the earlier wrappers to check channel compatibility, even though none can play the patch again. Both retained wrappers and cue time grow with previews already closed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dead owner entries are swept only on patch writes
- confidence: sure

## Files read

src/values/motion/motions.ts

<!-- done: 8 findings, files read: 1 -->
