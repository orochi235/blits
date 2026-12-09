## Sharing a motion patch across mixes leaves the first mix's crowd rows stale
- where: src/engine/lanes/crowd/rows.ts:302 (watchCrowd)
- scenario: Cue the same tween patch for a named subject in each of two mixes. Let the first mix fill its crowd row, then let the second mix claim the patch's watcher and number a different subject. Retarget the first mix's subject. The patch now owns a separate run buffer and notifies only the second mix, so the first mix continues folding its copied stretch toward the old target. Both mixes should refresh any crowd rows affected by the patch change.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanevoices.ts, src/values/motion/motions.ts, src/engine/history/seek/seek.ts
- size: design
- cause: one patch watcher overwritten by the latest mix
- confidence: sure

## A refilled lane can start a motion for a subject the caller never reads at positive weight
- where: src/engine/lanes/crowd/sample.ts:267 (move)
- scenario: Cue a tween at weight 0 and probe its subject A, which places A without calling the tween's initial-value function. Set the handle's weight to 1 and probe a different subject B at the same mix time. The refill sees A's earlier probe and calls `run.slot(A)`, invoking its initial-value function and storing a run. The general path would leave A's motion unstarted until A is actually read at positive weight.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a past probe is treated as a guaranteed motion read
- confidence: sure

## A staggered arc motion loses its frozen first value on a lane
- where: src/engine/lanes/crowd/sample.ts:75 (runMotion)
- scenario: Give an arc with `hold: 500` an active tween over two named subjects with stagger delays of 0 and 200 ms. Probe both to place them, then advance to 100 ms into the active part. The motion lane sets the delayed subject's weight to 0 and omits the tween. The general path honors the arc child's `freezesBefore` and folds the tween's initial value at elapsed 0, which is visible when it differs from the channel rest.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the motion fill skips the voice's pre-start freeze
- confidence: sure

## Files read

src/engine/lanes/crowd/rows.ts
src/engine/lanes/crowd/sample.ts

<!-- done: 3 findings, files read: 2 -->
