## A change before voice time zero is overwritten by the initial stretch
- where: src/values/motion/laws/changes.ts:334 (insert)
- scenario: With history enabled, start a glide at rest at 0 and call `set(subject, 5, -10)` before the first sample at voice time 0. The change is accepted and put in the older list, but the unchanged initial stretch at 0 immediately supersedes it, so the value remains 0 instead of 5 from the specified time onward. The projection path also leaves the initial stretch in force because `rebuild` skips it.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/chain.ts
- size: design
- cause: initial stretch doubles as a timed release at zero
- confidence: sure

## A callback failure during backdated insertion leaves the motion partly committed
- where: src/values/motion/laws/changes.ts:325 (commit)
- scenario: Keep history on a tween with an already committed target at voice time 100, then queue a target at 50. Let the duration callback succeed for the new stretch and throw once while rebuilding the stretch at 100. The change at 50 has already left the pending queue and been spliced into older history, while the stretch at 100 still starts from the old trajectory. If this was the only pending change, the next live sample also throws when `commit` reads `.at` from the empty queue. A retry should be able to land the change and rebuild its successors together.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: queue and history mutated before rebuild succeeds
- confidence: sure

## A timed change queued by a callback can be silently removed
- where: src/values/motion/laws/changes.ts:325 (commit)
- scenario: In a tween's per-subject duration callback for a queued retarget at 100, use a one-shot guard to call `set` on that same subject at 50. Since the current change has not been dequeued, the callback inserts the set at the head of the same list. `commit` shifts out the set while installing the retarget at 100, then processes that retarget a second time. The set should survive and determine where the later retarget begins.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: callback can reorder the pending list before an unconditional shift
- confidence: sure

## An explicit patch read starts an untimed change before the subject's first live sample
- where: src/values/motion/laws/chain.ts:41 (dueBy)
- scenario: Cue a glide at mix time 0, sync to 20 without probing subject A, and call `set(A, 5)`. An explicit `read(A, 30)` reports 5 because the change has no voice timestamp and the fallback uses mix time 20. If the first live sample of A is at voice time 50, the same `read(A, 30)` then reports the original value under retained history. Until the live sample stamps the set, the direct read should leave it waiting. Using the mix timestamp as voice time also ignores cue origin, rate, and stagger.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/values/motion/motions.ts
- size: design
- cause: projection timing fallback used for direct reads
- confidence: sure

## Projected and live wake-ups reverse the order of changes that land together
- where: src/values/motion/laws/chain.ts:41 (dueBy)
- scenario: Let a probed glide at rest sleep at voice time 100, queue an untimed `set(A, 1)`, then queue `set(A, 2, 200)`. A projection of the next frame at voice time 200 moves the first set to 200 and keeps it first in the tie, so the visible value is 2. A real sync to the same frame removes the sleeping set and reinserts it after the already timed set, leaving value 1. Projection should model the same change order as the wake-up.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: function
- cause: stable projection sort and wake queue reinsertion break ties differently
- confidence: sure

## A backdated change can permanently alter a stretch that must survive a rewind
- where: src/values/motion/laws/changes.ts:358 (insert)
- scenario: Use a linear tween with a 100 ms history window and a tape. Make a retarget at mix time 20 for voice time 50. Probe enough to commit it and let its predecessor age out by mix time 200, so the retarget is now the oldest retained stretch. At 200, queue a set to a different position at voice time 25, then sample it. Insertion rebuilds the retained retarget from the set and overwrites the only copy of its original start. Seek back to a recorded frame at 150 within the history window. Even though that frame predates the set, the tween still starts its retarget at the rebuilt position. The seek should recover the original retarget trajectory.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts
- size: design
- cause: backdated rebuild overwrites the retained rewind baseline
- confidence: sure

## Files read

src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 6 findings, files read: 3 -->
