## Joining a second mix's crowd disconnects the first crowd from motion changes
- where: src/engine/lanes/crowd/rows.ts:302 (watchCrowd)
- scenario: Cue one unbounded numeric glide in two mixes, naming subject A in the first and B in the second. Keep probing both across frames until their crowds cache the stretches, with the second crowd registered last. Queue an explicitly timed push for A and probe A in the first mix after that time. The first crowd still folds its old stretch and never commits the push on that read. The general path reads the changed run. The second crowd owns the only watcher, so the change invalidates its rows alone.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanevoices.ts, src/values/motion/motions.ts
- size: design
- cause: one watcher overwritten across independent lane registries
- confidence: sure

## A motion lane drops an arc subject's frozen first frame during stagger
- where: src/engine/lanes/crowd/sample.ts:75 (runMotion)
- scenario: Give an arc's active tween two named subjects with stagger delays of 0 and 100 ms and a nonzero starting value. Probe both during the active part and advance to another frame before the later subject's delay runs out. The motion lane writes zero weight for that subject because elapsed time is negative. The general path shows the tween at elapsed 0 because arc-owned motions freeze before their start. The crowd path also clamps to 0 for the corresponding one-subject voice.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/sample.ts
- size: function
- cause: motion lane bypasses the voice's freeze-before rule
- confidence: sure

## Files read

src/engine/lanes/crowd/rows.ts
src/engine/lanes/crowd/sample.ts

<!-- done: 2 findings, files read: 2 -->

