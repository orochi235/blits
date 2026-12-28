## Packed crowd keys apply easing at an exact interior stop
- where: src/engine/lanes/crowd/crowd.ts:386 (rows)
- scenario: Cue a 1000 ms numeric keys patch on one named subject with values 0, 10 and 20 at phases 0, 0.5 and 1. Give the middle stop a custom easing `u => u / 2`, probe to place the row and keep the crowd filling, then probe at 500 ms. The packed path eases the incoming segment at 1 and folds 5. The ordinary keys reader returns the keyed value 10 directly at that stop.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/keyrows.ts
- size: function
- cause: packed stop search treats an exact interior hit as interpolation
- confidence: sure

## Wide tween refills reconstruct a backward-held sample before its first frame
- where: src/engine/lanes/crowd/bare.ts:170 (unbareLane)
- scenario: On a wide linear tween of 100 ms with subjects staggered by 0 and 200 ms, retarget the later subject from 0 to 100 at explicit voice time -50 ms and let the change commit. Reverse the voice after both subjects have started. When the voice reads 140 ms, the earlier subject is still playing and the later one holds its first frame at effective elapsed 0, where the tween reads 50. Probe that subject from the lane, queue a later retarget at voice time 5, then probe again at the same mix time. Stretch invalidation reconstructs the cached sample at raw elapsed -60, yielding 0, which `settle` can reuse in the refill. The previous lane sample was 50 and the queued change is still ahead.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: sample reconstruction omits the first-frame clamp applied by the fill
- confidence: likely

## A nested probe can lose the current bare tween contribution
- where: src/engine/lanes/crowd/bare.ts:97 (bareRows)
- scenario: Fill a crowd of named tweens after placing enough subjects to fill the lane table's capacity. On the next frame, have the first tween's custom easing probe a new subject once and then return its normal linear result. Registering that subject grows the lane table and replaces each channel's values buffer. The outer tween folds into the old buffer it captured before calling the easing, so its subject's probe reads a pose missing that tween's contribution.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: channel buffer captured before a reentrant easing call
- confidence: sure

## Files read

src/engine/lanes/crowd/bare.ts
src/engine/lanes/crowd/crowd.ts
src/engine/lanes/crowd/placed.ts
src/engine/lanes/crowd/seat.ts

<!-- done: 3 findings, files read: 4 -->
