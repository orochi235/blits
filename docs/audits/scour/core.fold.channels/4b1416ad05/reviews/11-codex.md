## Vector means skip the channel's copier after the second contribution
- where: src/engine/fold/mean.ts:108 (foldMean)
- scenario: Add a copy hook to `vec(2, mean())` that registers each returned tuple in a WeakMap, following the customized-vector copier in test/engine/fold/channels.test.ts. With one writer the probe's tuple is registered. With two equal-weight writers contributing [0, 0] and [2, 4], the probe returns the raw [1, 2] created by the stock lerp, so the metadata lookup fails. The hook should also run for the blended pose value.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the stock vector allocation shortcut ignores the channel copy hook
- confidence: sure

## A mean can run its copy hook twice on the final object
- where: src/engine/fold/mean.ts:110 (foldMean)
- scenario: Use a custom mean of plain point records with a lerp that returns a fresh point, and a channel copy hook that allocates a point and attaches host metadata keyed by that point, as the customized copier in test/engine/fold/channels.test.ts does for vectors. With two writers, the first point registers the field for deferred copying in take(). The lerp result is copied immediately, then closeLent() copies that already-owned final point again. The copy hook receives its own output instead of the lerp result on the last call, which can lose metadata derived from the original point's identity.
- evidence: read
- severity: low
- fix:
- size: function
- cause: eager ownership of the lerp result leaves the field marked as lent
- confidence: sure

## Paging drops a rebuild that starts in the same frame as its preceding snapshot
- where: src/engine/fold/step-batches.ts:136 (packBatchesAfter)
- scenario: Use the paged fixed-step setup in test/engine/history/step-pages.test.ts with a 10 ms step, a 20 ms cap, and snapshots 200 ms apart. At a snapshot frame, probe to take the snapshot, then seek the voice handle to 0 and probe again before the next sync. The second probe starts a new step generation in the snapshot's frame, but the snapshot remains from before the rebuild because the snapshot interval has not elapsed. Take sparse capped reads before the next snapshot. When the preceding snapshot is paged, its page rejects the new generation because its starting sequence equals the snapshot's sequence. The next snapshot is already past those reads, so preparing a time between the snapshots can no longer recover the recorded capped batches.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the generation filter treats the snapshot frame as an exclusive boundary even for a different generation
- confidence: likely

## Spreading a whole-array mean preserves averaging but drops its declared width
- where: src/engine/fold/mean.ts:53 (mean)
- scenario: Declare `mean<[number, number]>({ width: 2, lerp })` and spread it into a new channel to add bounds or a copy hook. Spreading a mean is already exercised in test/engine/fold/channels.test.ts. With the spread channel, probe still averages the tuple because the merge callback carries mean identity, but pull reserves one scalar per subject because the width was registered against the original object. Pull should reserve two columns per subject, including where the mean is omitted.
- evidence: read
- severity: medium
- fix: src/engine/fold/channels.ts
- size: design
- cause: mean identity follows the merge callback while declared width follows object identity
- confidence: sure

## A negative-bounded max reports its upper bound for every contribution
- where: src/engine/fold/channels.ts:446 (max)
- scenario: Use `max({ bounds: [-60, 0] })` to select the louder of two levels in decibels. Full-weight contributions of -24 and -12 produce 0 because the fold starts at 0 and neither value can win. The channel should select -12 within the declared range.
- evidence: read
- severity: medium
- fix: src/engine/lanes/qualify.ts, src/gpu/wgsl/channels.ts
- size: design
- cause: the initial maximum is fixed at zero even when zero dominates the declared range
- confidence: sure

## Repeated handle scrubs grow the step journal throughout a pause
- where: src/engine/fold/step-batches.ts:49 (beginBatches)
- scenario: With a history mix and a fixed-step stateful patch, set the mix rate to zero, keep syncing host frames, and repeatedly scrub a voice with handle.seek followed by a probe. Each rebuild creates a new batch generation even if that probe has no steps to run. The mix time never advances by history.every, so remember() retains the same oldest snapshot, and beginBatches() never discards the generations accumulated after it. The journal grows with the number of scrubs even after their host frames fall out of the configured history window.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: design
- cause: step generation retention depends only on snapshots spaced by mix time
- confidence: sure

## Files read

src/engine/fold/channels.ts
src/engine/fold/mean.ts
src/engine/fold/step-batches.ts

<!-- done: 6 findings, files read: 3 -->
