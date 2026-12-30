## A vector mean bypasses its copier once a second voice contributes
- where: src/engine/fold/mean.ts:108 (foldMean)
- scenario: Give `vec(2, mean())` a `copy` callback that returns a fresh tuple registered in a WeakSet, then probe one or two equal-weight writers. The one-writer pose contains a registered tuple. Adding the second writer makes the pose hold an unregistered tuple because the stock-lerp shortcut returns the new array directly. The copier should apply to the folded value in both cases.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: stock-vector shortcut ignores the channel copier
- confidence: sure

## A mean can lose its first value before a second voice is folded
- where: src/engine/fold/mean.ts:97 (foldMean)
- scenario: Cue the same patch twice at staggered starts on a `mean<{ x: number }>` channel, both at full weight. Have the patch fill and return one reusable plain object from its phase, producing x values of 2 and 6 at the probe. The first writer's object is lent until the fold closes, so the second writer overwrites it to 6 before interpolation sees either input. The mean returns 6 instead of 4.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the first accumulator borrows the patch's mutable record
- confidence: sure

## A qualified scalar lane can keep using the old interpolation
- where: src/engine/fold/channels.ts:163 (laneNumericOf)
- scenario: Use the two equal-weight scalar role members from `test/engine/lanes/fill-edges.test.ts` with values 0 and 8. First pull with the stock `sum()` lerp to build the lane, then replace it with the test's quadratic lerp and pull on a later frame. The replacement leaves the channel eligible under the same slot flags, and the reused lane's cached `linear` flag still selects the stock lerp in `gatherInto`. A general fold yields 2 while that lane yields 4.
- evidence: read
- severity: medium
- fix: src/engine/lanes/qualify.ts, src/engine/lanes/pull/gather.ts
- size: function
- cause: qualification and role folding cache interpolation separately
- confidence: likely

## Fixed-step batches can grow indefinitely when a step throws on every probe
- where: src/engine/fold/step-batches.ts:62 (beginBatches)
- scenario: Use a history-enabled voice with `stepMs: 10` and `maxDt: 20`, and probe at 20 ms intervals from the start. A step callback succeeds at the first grid tick of each pair and throws at the second, such as when a host operation fails on that tick. The next capped read skips the failed tick, so each frame adds another successful partial batch. The throw exits before the snapshot path and a history window never prunes the rows, even as transport frames expire. Retained batches should remain bounded across repeated failures.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: pruning depends on snapshots skipped after step failures
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/mean.ts
src/engine/fold/step-batches.ts

<!-- done: 4 findings, files read: 3 -->
