## A paused mix accumulates a trail record for every distinct batch layout
- where: src/engine/lanes/pull/trail.ts:104 (Trail.record)
- scenario: At rate 0, repeatedly pull the same visible objects in changing orders as the host sorts them for display. Each new ordering gets a separate record and a copy of the output columns at the same mix time, even though it supersedes every subject and channel of the previous ordering. The retained data should track the latest value per subject and channel at that time, rather than the number of layouts the host has tried.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: deduplication by exact batch layout
- confidence: sure

## Dropped objects remain strongly held in the pull trail
- where: src/engine/lanes/pull/trail.ts:193 (Trail.forget)
- scenario: Pull a batch of temporary scene objects, then drop those objects while the mix is paused. Even after enough drops to build the weak index and clear the tombstone set, every dropped object is still strongly referenced by the recorded batch list. A drop should release the trail's reference without waiting for more sampled times or a cue from current.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: forgetting edits the index but retains the source rows
- confidence: sure

## The first retarget can use an unwritten channel only on the general pull path
- where: src/engine/lanes/pull/pull.ts:414 (readAll)
- scenario: With `retargets: true`, animate numeric x and y with lane-compatible voices and pull only x for a warmed subject. Then mute the old y voice, cue a y replacement from current, and sample its start. With lanes off, the general pull kept y via `mix.keep`, so the replacement starts from the old y value. A lanes-only pull kept only the x column, so the replacement folds y afresh and starts at rest. A channel omitted from the columns should take the same fallback on both paths.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: general rows save a full probe pose before the first retarget
- confidence: sure

## A throwing rest comparison can leave later lanes-only rows committed
- where: src/engine/lanes/pull/pull.ts:333 (readAll)
- scenario: Warm a batch on lanes with a motion voice and a channel whose custom equality callback compares against rest. Call `atRest` to enable rest stamping. Arrange a due motion change on the second subject and have the equality callback throw for the first subject during the next pull. The lanes-only run marks both rows read and queues both outputs before the first comparison. Cleanup then preserves the second subject's change and flushes its row. The general path stops at the first comparison and never reads or commits the second subject.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/columns.ts
- size: function
- cause: lane run records progress before per-row callbacks
- confidence: likely

## Files read

src/engine/lanes/pull/early.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/trail.ts

<!-- done: 4 findings, files read: 3 -->
