## A failed backdated release leaves a partially rebuilt run
- where: src/values/motion/laws/changes.ts:325 (commit)
- scenario: Commit a tween retarget at voice time 200, then queue one at 100. If the tween's per-subject duration callback succeeds for the new stretch but throws while rebuilding the stretch at 200, the queue has already dropped the change at 100 and insert has already spliced it into the older stretches. Once the callback recovers, a retry still uses the old start at 200, causing a discontinuity instead of rebuilding it from the new motion at 100.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: dequeue and history mutation before rebuild succeeds
- confidence: sure

## A change before voice time zero is replaced by the original stretch at zero
- where: src/values/motion/laws/changes.ts:355 (insert)
- scenario: Queue a tween retarget at voice time -50 and first sample at 0. The retarget is released from the original stretch but inserted before it. Rebuild skips the original stretch because it has no change, so the live sample at 0 follows the original goal and the retarget never takes effect at any nonnegative time. A negative release time should start the requested stretch before zero and leave it in force at zero.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/chain.ts
- size: design
- cause: initial stretch treated as a timed replacement
- confidence: sure

## A sleeping change and an explicit change at its wake run in opposite orders in preview and live
- where: src/values/motion/laws/chain.ts:51 (dueBy)
- scenario: With a stationary tween at 0, let the mix sleep at voice time 1000. Call an untimed set to 10, then an explicit set to 20 at 2000. Project a wake at 2000 before syncing there. Projection sorts both to 2000, preserves the sleeping change's old queue position, and ends at 20. Waking removes the sleeping change from its old position and inserts it after the explicit change at 2000, so the live read ends at 10.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: function
- cause: projected retiming preserves the pre-wake order on ties
- confidence: sure

## A first-read change compares the mix clock with the subject's voice clock
- where: src/values/motion/laws/chain.ts:48 (dueBy)
- scenario: Cue a stationary tween at mix time 1000. Before the voice has met a subject, set that subject to 20 without a time. If its first read is a projection at mix time 1100, the subject is sampled at voice time 100 and its set is excluded because made is 1000. A live first read there stamps the set at voice time 100 and yields 20. The same mismatch occurs for a staggered subject or a voice at a different rate.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts, src/values/motion/motions.ts
- size: design
- cause: unstamped change uses mix time as a voice timestamp
- confidence: sure

## A release callback can cause commit to discard a different queued change
- where: src/values/motion/laws/changes.ts:325 (commit)
- scenario: Commit a tween retarget scheduled for 200. Have its per-subject duration callback, with a one-shot guard, call set on the same patch and subject with an explicit time of 100. The callback inserts that set at the front of the same queue. When the callback returns, shift drops the set at 100 instead of the retarget being committed. The original retarget is then applied a second time and the set never lands.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: callback can reorder the queue before its head is removed
- confidence: sure

## Files read

src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 5 findings, files read: 3 -->
