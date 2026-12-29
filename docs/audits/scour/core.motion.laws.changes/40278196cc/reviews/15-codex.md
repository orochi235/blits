## A read ahead reverses the order of a first-read edit and a timed edit
- where: src/values/motion/laws/chain.ts:80 (dueBy)
- scenario: A mix cues a linear 1,000 ms tween from 0 to 0 without probing subject A. At voice time 20 the host calls `p.set(A, 10)`, then schedules `p.set(A, 20, 50)`. With the subject still unmet, projecting a probe at 100 sorts the untimed set by its remembered creation time of 20 and shows 19 as the timed set eases from 20 toward 0. Syncing to 100 and probing A for the first time shows 10 because the untimed set is stamped at 100, after the timed set. The projected first probe should preserve the documented ordering of timed and untimed edits.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: function
- cause: preview substitutes creation time for first-read time
- confidence: sure

## Rewinding one clock leaves its removed change baked into another clock's retarget
- where: src/values/motion/laws/changes.ts:247 (cut)
- scenario: Cue a linear 1,000 ms tween from 0 to 0 on a history mix. At frame time 100, set A to 100 at voice time 100 and play that change. Cue the same patch on a second mix, probe A there, then make and play a retarget to 200 at voice time 200 on the second clock. The retarget starts from 90. Seek the first mix back to 50, before its set was made. The first mix's set is removed and the other clock's retarget is retained, but the retained stretch still starts from 90. Reading the patch at 200 should give 0, the unedited predecessor's position at the retained retarget's release.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: clock-filtered rollback keeps dependent stretches without rebuilding them
- confidence: sure

## A discarded release attempt supplies the duration of its retry
- where: src/values/motion/laws/changes.ts:372 (released)
- scenario: Sample an unowned linear tween using its patch `at` method, as in the standalone release-callback tests. Start it from 0 toward 100 over 1,000 ms and queue a retarget to 200 at 200 ms. For the retarget, use a duration callback that reads the position at 200 ms and chooses 200 ms if the position is at least 15, otherwise 100 ms. On the first attempt only, after choosing the duration, queue a set to 0 at 100 ms and sample the patch at 150 ms, with the callback supplying 1,000 ms for that nested set. The nested sample commits the set, and the outer commit detects the revision change and retries the retarget. The new predecessor has reached 10 at 200 ms, but the retry skips the callback and still takes 200 ms because the discarded attempt cached the answer it took while the position was 20.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: callback answers are memoized before the release passes its revision check
- confidence: sure

## A callback rebuilding a later stretch reads the obsolete stretch at its release
- where: src/values/motion/laws/changes.ts:151 (peekStretch)
- scenario: On a history mix, play a linear tween from 0 to 100 over 1,000 ms, retarget to 200 at 200 ms and probe at 250 ms. Then backdate a set to 0 at 100 ms and probe again. When the easing callback runs while rebuilding the 200 ms retarget, have it read `p.read(A, 200)` once, with a guard around the nested read. It sees 20 from the old retarget. The rebuilt retarget is still in progress and its predecessor has reached 10, which is what the release callback should see. The nested read seeds itself from the old committed retarget and stops at the in-progress insertion before reaching the rebuilt predecessor.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/chain.ts
- size: design
- cause: nested reads lack the in-progress predecessor chain
- confidence: sure

## Tape replay loses the stagger offset of an unmet subject's sleeping edit
- where: src/values/motion/laws/changes.ts:96 (change)
- scenario: A history mix has played and settled subject A but has never probed B, whose stagger is 1,500 ms. Read the mix as inert at voice time 1,000 and set B to 50 without a time. The live change keeps B's unclamped time of −500, so waking at voice time 2,000 places the set at B's elapsed time of 500. Before ever waking the edit live, seek to a frame before the edit and project forward through the recorded call to that wake. The tape copy keeps the clamped time of 0 and drops −500. The projected wake adds 1,000 to 0, leaving the set due at B's elapsed time of 1,000, outside the projected probe.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the tape copy omits firstUnclamped
- confidence: likely

## Files read

src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/stretch.ts

<!-- done: 5 findings, files read: 3 -->
