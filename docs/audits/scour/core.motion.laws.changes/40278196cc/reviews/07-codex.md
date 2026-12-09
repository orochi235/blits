## Backdating a set without history inherits a target from the future
- where: src/values/motion/laws/changes.ts:323 (commit)
- scenario: Cue a linear 1000 ms tween from 0 to 100 on a default mix. Retarget to 200 at voice time 200 and probe at 250 so it commits. Then call `set(subject, 0, 100)`, sync to 260, and probe again. A read at 200 now returns 20 because the set inherited the only remaining stretch's target of 200. If both changes were queued before the first probe, the set inherits 100 and the retarget starts at 10. The explicit times specify the same release order in both cases.
- evidence: read
- severity: medium
- fix: src/values/motion/motions.ts
- size: design
- cause: backdated release falls back to the latest stretch after pruning
- confidence: sure

## A second pre-start edit can release from a pose set later
- where: src/values/motion/laws/chain.ts:18 (insertStretch), src/values/motion/laws/changes.ts:328 (commit)
- scenario: With history enabled, cue a linear 100 ms tween from 0 to 0. Commit `set(subject, 50, -50)`, then queue `to(subject, 100, -100)`. Reading at voice time -75 returns 62.5 because the first set replaced the initial stretch and supplies 50 as the starting pose at -100. Queuing both calls before committing returns 25, because the retarget starts from the initial pose of 0. The original pose is still in the first set's prior version.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: release lookup overlooks the displaced initial stretch
- confidence: sure

## Repeated backdated edits retain every revision of a later stretch
- where: src/values/motion/laws/chain.ts:27 (insertStretch)
- scenario: Give a mix a short history window, schedule a tween retarget at voice time 200, and play past it. Keep editing and probing a set at voice time 100 while the mix clock advances. Each edit rebuilds the retarget at 200 and its prior points to the entire previous revision. Once old frames fall out of history, pruning removes older stretches from the chain but the latest retarget still owns all of its obsolete revisions. Memory grows with the total number of edits, even for one subject and a fixed history window.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/lives.ts
- size: function
- cause: retained stretch's prior chain is never pruned
- confidence: sure

## A callback can release an untimed change at an undefined time
- where: src/values/motion/laws/changes.ts:320 (commit)
- scenario: Use an unattached linear tween through its public `at` method with a testing `setting`. Queue a timed retarget at 100, then arm the tween's `ms` callback to call `set(subject, 5)` once while that change is being released. With no owner the new set is untimed. The commit loop stamps untimed changes only before invoking the callback, then consumes the newly queued set with `at === undefined`. The resulting tween evaluates at a NaN phase even though its elapsed time and all supplied values are finite. The set should get a valid read time before it is released.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: commit assumes callbacks can enqueue only stamped changes
- confidence: sure

## A read ahead can reverse two sleeping sets that land together
- where: src/values/motion/laws/chain.ts:67 (dueBy)
- scenario: Let a constant linear tween's mix sleep at voice time 1000. Set its subject to 10 without a time, seek the voice back to 500 while still asleep, and set the subject to 20 without a time. Both sets move to voice time 500 at wake. A projection at the wake sees the second set first because the pending queue was sorted by the old times 500 and 1000, so it shows 10. The real wake requeues both in host call order and shows 20.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tied retimed changes keep queue order instead of wake order
- confidence: sure

## Files read
src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 5 findings, files read: 3 -->
