## A projection can replay an older input after a grid change moves sampling backward
- where: src/engine/history/sorted.ts:11 (lastIndex)
- scenario: On a transport with input history and a member grid of 100 ms, probe a constant patch with a changing input weight at time 0. At transport time 60, set the transport grid to 100 ms and probe a second value at sample time 60. At transport time 61, remove the transport grid, sync, and probe a third value at sample time 0, as in the grid-removal pattern in test/engine/time/grid-writes.test.ts. Save that frame and advance before projecting it. The replay journal is in frame order with sample times [0, 60, 0]. The binary search for sample time 0 rejects the middle entry and returns the first weight. The numbered projection should use the third weight that the requested frame read.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/history/tape/project.ts, src/engine/fold/weigh.ts
- size: function
- cause: time binary search over an input journal ordered by frame
- confidence: sure

## A backward grid change skips the checkpoint even with history.every set to zero
- where: src/engine/history/history.ts:571 (remember)
- scenario: With `history.every: 0`, probe a patch that returns an incrementing `setting.keep` counter. Use a member grid of 100 ms and probe at sample time 0, then enable the transport grid at time 60 and probe at sample time 60. Remove the transport grid at time 61 and probe at sample time 0 again. The sampled-time difference from the previous checkpoint is negative, so the latest read gets no checkpoint. After advancing, a projection of the last numbered frame starts from the first sample-0 checkpoint and cannot reproduce the counter after the two later reads. Checkpoint eligibility needs to account for the sample moving backward.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts, src/engine/history/seek/seek.ts
- size: function
- cause: checkpoint spacing assumes sample time only increases
- confidence: sure

## Projection reinitializes a patch's state when it declares no step callback
- where: src/engine/history/history.ts:563 (remember)
- scenario: Use a patch whose `state(subject)` captures the subject's starting x into a plain object, whose sample returns that saved x, and which has no step callback. Probe with x = 5, save that frame, change the subject's x to 20, and advance. The live patch still uses 5, but projecting the saved frame runs the initializer again through `freshOf` and returns 20. The declared initializer creates state on the first frame the patch sees the subject, so that historical read should get the original 5.
- evidence: read
- severity: medium
- size: line
- cause: checkpoint eligibility omits state-only patches
- confidence: sure

## A later rest can hide a contribution in an earlier numbered frame
- where: src/engine/history/history.ts:197 (restedBy)
- scenario: Use a member grid of 100 ms and a voice fading at rest whose subject contributes a positive x at sample time 60 and reaches zero at sample time 0. Leave another subject contributing so the voice stays live. Enable the shared transport grid at time 60, sync and probe the positive x, and save the frame number. At time 61, disable the shared grid, sync, and probe the subject at sample time 0 to mark it rested. Project the saved frame. Since the rest's sampled time 0 is below 60, `restedBy` marks the subject rested despite its rest frame being later than the cut. The contribution path then skips the subject instead of reproducing its positive x.
- evidence: read
- severity: medium
- size: function
- cause: rest cutoff checks frame order only at equal sample times
- confidence: sure

## Repeated sync-driven anchor updates grow a pending voice's control log past the history window
- where: src/engine/history/history.ts:79 (noteControls)
- scenario: With a short history window, cue a named finite voice and a second voice anchored to the first voice's end. Repeatedly seek the first handle back to the start before it finishes and keep syncing the mix forward. The second voice stays pending and its predicted start moves forward at each reset. Placement during sync records each new start, but the moving path returns before journal trimming. Since the host never writes the waiting handle, its old controls stay in memory even as the frames that needed them expire.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: control pruning depends on a write outside a move
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/sorted.ts

<!-- done: 5 findings, files read: 3 -->
