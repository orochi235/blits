## Reading a patch from its own duration callback can recurse until the stack overflows

- where: src/values/motion/laws/changes.ts:156 (peekStretch)
- scenario: Start a tween and probe its subject once. Have its per-subject duration callback use `p.read(subject, 100)` to choose the duration, enabling that lookup only after the first probe. Queue a retarget at voice time 100 and probe at 100. The retarget is still pending while its duration is evaluated, so the explicit read previews the same retarget and calls the same duration callback again. The read ends in a stack overflow instead of making progress from the stretch the callback is measuring or reporting a deliberate cycle error.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: design
- cause: preview re-enters a release already evaluating its parameters
- confidence: sure

## A nested sample can make the outer commit discard a newly queued change

- where: src/values/motion/laws/changes.ts:403 (commit)
- scenario: Use a standalone tween through `p.at(0, subject, setting({ elapsed }))`, as supported by the patch testing API. Queue a retarget at 100. During that retarget's duration callback, use a one-shot guard to sample the same subject at 100, then queue a second retarget at 200. The nested sample empties and clears the original pending list. The second retarget gets a new list, but the outer commit still holds the now-empty original and clears the slot and PENDING flag again. Sampling through 200 then skips the second retarget.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: queue cleanup checks length without checking list identity
- confidence: sure

## A nested sample can leave a retarget starting from the wrong stretch

- where: src/values/motion/laws/changes.ts:396 (commit)
- scenario: Sample a standalone linear tween from 0 to 100 over 1000 ms with `p.at` and `setting({ elapsed })`. Queue a retarget at 200. In its duration callback, use a one-shot guard to set the subject to 50 at 100 and sample at 150. That nested sample commits the set and leaves the 200 ms retarget queued. The outer commit sees the retarget still in the queue and publishes the release it sampled before the set, so the position at 200 is 20. The retarget should start at 55, where the tween from 50 toward 100 has reached by then.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: release validates queue membership but does not recheck its predecessor
- confidence: sure

## Files read

src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 3 findings, files read: 3 -->
