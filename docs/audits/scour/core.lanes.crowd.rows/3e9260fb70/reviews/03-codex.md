## Cueing a shared motion in a second mix leaves the first mix's crowd sampling an obsolete stretch
- where: src/engine/lanes/crowd/rows.ts:302 (watchCrowd)
- scenario: Cue a scalar glide for one named subject in a mix and probe until its crowd caches the stretch. Cue the same glide for the same subject in a second mix with the same channel and probe it. Call `glide.set(subject, 10, 100)` and advance and probe the second mix past voice time 100 before advancing the first mix. After the second mix commits the set, the first crowd still folds its copied pre-set stretch because the patch only calls the second mix's watcher. Each voice should read the changed stretch at its own voice time.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanevoices.ts, src/values/motion/motions.ts
- size: design
- cause: one watcher is overwritten when another mix registers a crowd row
- confidence: sure

## A retained crowd motion patch keeps a discarded mix alive
- where: src/engine/lanes/crowd/rows.ts:302 (watchCrowd)
- scenario: Keep a single-subject glide patch in a controller, cue and probe it in a mix, then discard the mix while keeping the patch. The patch's strong watcher reference still reaches the Lanes host and the mix, including its voices and subjects. There is no later probe to run leaveCrowd and clear the reference. Retaining the patch should allow the discarded mix to be collected, as the motion owner's weak mix reference already allows.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/sample.ts, src/engine/lanes/qualify.ts, src/engine/history/seek/seek.ts, src/values/motion/motions.ts
- size: design
- cause: motion invalidation watcher holds its host strongly
- confidence: sure

## A wide motion in an arc loses its held first pose during a subject's stagger
- where: src/engine/lanes/crowd/sample.ts:75 (runMotion)
- scenario: Give an arc a spring as its active patch, with a nonzero starting value and a positive stagger for a subject. Use an all-subject voice and probe the subject repeatedly after the active child starts but before its stagger runs out. Once the probe uses the lane, runMotion sees negative elapsed time and gives the motion zero weight. The general path shows the spring at voice time zero because motion children of arcs freeze before their per-subject start. The lane should contribute that first pose as well.
- evidence: read
- severity: medium
- size: function
- cause: wide motion sampling checks raw elapsed without applying the voice's held-time rules
- confidence: sure

## Files read

src/engine/lanes/crowd/rows.ts
src/engine/lanes/crowd/sample.ts

<!-- done: 3 findings, files read: 2 -->
