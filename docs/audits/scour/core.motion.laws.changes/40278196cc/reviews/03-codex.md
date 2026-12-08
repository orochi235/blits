## A wake-time projection reverses the live order of changes that land together
- where: src/values/motion/laws/chain.ts:51 (dueBy)
- scenario: With a previously sampled subject asleep at voice time 10, call set without a time, then queue a different set explicitly at 20. Project a wake at which the voice reaches 20. The projected untimed set moves from 10 to 20 and the stable sort leaves it before the explicit set, so the explicit set wins. On a live wake at 20, retime removes the sleeping set and reinserts it after the existing time-20 entry, so the sleeping set wins. The projected wake should match the live wake.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: function
- cause: sorting projected wake times preserves the pre-retime queue order
- confidence: sure

## A failed rebuild partially inserts a backdated change and cannot retry it
- where: src/values/motion/laws/changes.ts:325 (commit)
- scenario: Keep an applied tween change at 100 with history, then queue a change at 50. Use a per-subject duration callback that succeeds for the time-50 release but throws once while rebuilding the time-100 release. The queue has already dropped the time-50 change and insert has already placed its stretch in the older chain. On retry the time-100 stretch still starts from its old trajectory. If this was the sole pending change, the next commit also dereferences an empty queue with PENDING still set. A failed insertion should leave the original chain and a retryable change.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: queue removal and history mutation precede a fallible rebuild
- confidence: sure

## A duration callback can cause a newly queued change to be silently dropped
- where: src/values/motion/laws/changes.ts:325 (commit)
- scenario: When the live read releases a queued tween retarget at 100, let the per-subject duration callback queue a set at 50 on the same subject once. The set is inserted at the head of the pending list. On return, commit shifts off the set even though it just evaluated the retarget. It then evaluates the retarget again and never applies the set. Both changes should be applied in time order.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the head of the pending list is assumed stable across user callbacks
- confidence: sure

## Files read

src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 3 findings, files read: 3 -->
