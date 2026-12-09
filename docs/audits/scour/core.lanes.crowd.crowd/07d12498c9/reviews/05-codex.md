## A zero-weight refill loses a crowd motion sample already read in the same frame
- where: src/engine/lanes/crowd/crowd.ts:398 (rows)
- scenario: Let a single-subject tween crowd become warm. Probe the subject at voice time 100 at weight 1, set the voice weight to 0, and probe again without syncing. Retarget the tween at voice time 50, restore weight 1 and probe again in the same frame. The zero-weight refill skips `move` and its `settle`, so the second probe advances the subject's lane-fill stamp without transferring the first sample to its record. The third probe can read the retroactive change; the general path preserves its already-read delta across the zero-weight read and reuses it until the next frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: weight check bypasses same-frame sample preservation
- confidence: sure

## A crowd motion can skip a retarget queued by its own weight signal
- where: src/engine/lanes/crowd/crowd.ts:402 (rows)
- scenario: Cue a tween naming one subject with a weight signal that normally returns 1. After the row has a copied stretch, have the signal queue a tween retarget timed before the current voice time on its next call. The watcher sets `STALE` and the patch sets its pending flag, but the fill tests the flags it read before the signal and folds the old copied stretch. The general path weighs before sampling and sees the due change on that read.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stretch flags cached across the weight callback
- confidence: sure

## A weight signal that finishes its motion subject can crash the crowd fill
- where: src/engine/lanes/crowd/crowd.ts:392 (rows)
- scenario: Cue one named subject on a tween with a weight signal. After the subject has been placed, have the signal call that handle's `fade({ subject, over: 0 })` and return 1. The synchronous fade unplaces the row, clears its record, and resets `Row.MET`. The fill continues with its pre-callback placement check and dereferences the now-missing record's `probed` instead of skipping the removed row.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: placement is validated only before calling user code
- confidence: sure

## A retarget during a crowd fill can give an already-folded tween sample the previous fill's stamp
- where: src/engine/lanes/crowd/bare.ts:142 (unbare)
- scenario: Warm a named tween A and a later named voice B reaching the same subject. During the first fill at time 100, let A fold bare, then let B's weight signal retroactively retarget A once. The watcher materializes A's sample before changing the stretch, but `bareNow` and `bareFill` still refer to the preceding fill. The probe receives A's old stretch evaluated at 100, while the retained sample is from the previous time and fill. Invalidate the fill by changing an unrelated voice's weight, then probe again at 100. Settlement cannot recover the sample the first probe read, so the second probe can see the retarget in the same frame. On the general path A's contribution was cached before B ran.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/crowd.ts, src/engine/lanes/keys/fill.ts
- size: design
- cause: crowd-wide sample timestamp is published after callbacks can materialize a current sample
- confidence: sure

## Files read
src/engine/lanes/crowd/bare.ts
src/engine/lanes/crowd/crowd.ts
src/engine/lanes/crowd/placed.ts
src/engine/lanes/crowd/seat.ts
<!-- done: 4 findings, files read: 4 -->
