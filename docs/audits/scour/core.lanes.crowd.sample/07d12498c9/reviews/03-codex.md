## A long-lived crowd retains every distinct motion law used by departed voices
- where: src/engine/lanes/crowd/rows.ts:299 (lawKeyed)
- scenario: Keep a named tween alive on a mix and repeatedly play and stop named springs with distinct stiffness values on the same channel. Each distinct law leaves a string and an array in `lawsByKey` after the spring is buried and compacted. The map grows with historical voices even when the active voice count stays flat.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanes.ts
- size: design
- cause: law interning has no eviction while any crowd survives
- confidence: sure

## Reusing one motion patch leaves earlier crowd rows sampling obsolete stretches
- where: src/engine/lanes/crowd/rows.ts:278 (newRow)
- scenario: Play one tween patch for a named subject until its crowd row caches a bare stretch. Play the same patch for a second named subject, then retarget the first. The second row takes over the patch's sole watcher, so the earlier row keeps folding its old copied stretch. It should read the first subject's updated run.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/crowd.ts, src/engine/lanes/lanevoices.ts, src/values/motion/motions.ts
- size: design
- cause: watcher ownership transfers without disabling earlier crowd caches
- confidence: sure

## Space-delimited channel names can transfer the wrong idle state during regrouping
- where: src/engine/lanes/crowd/rows.ts:106 (join)
- scenario: Keep a crowd writing channel `a b` and a crowd writing channels `a` and `b`, with enough named subjects that their different probe rates make one idle and the other busy. Force a rebuild by adding a voice on another channel. The two channel lists both match `a b`, so copied placements in one crowd inherit the wrong idle flag while their per-subject idle counts retain the old flag. A subject can then read laned values missing the idle crowd's contribution, or remain blocked from the lane path after the crowd wakes.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: ambiguous channel-list serialization
- confidence: sure

## A NaN weight signal poisons the laned pose instead of skipping its motion
- where: src/engine/lanes/crowd/sample.ts:203 (runMotion)
- scenario: Give a tween across multiple subjects a weight function that returns `NaN` when a subject's input is missing. After the subject has a numbered stretch, a fill that takes the bare-stretch path folds the sample with `NaN`, poisoning a sum channel. The general path's `silent` and this file's `move` both skip the contribution because the weight is not positive.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fast path tests nonpositive weight instead of requiring positive weight
- confidence: sure

## A zero-weight lane probe can cache a motion sample the probe never read
- where: src/engine/lanes/crowd/sample.ts:343 (settle)
- scenario: With a previously numbered tween on a lane, set its weight to zero and probe on a new frame. The bare fill stamps `Sampled.BARE` before skipping the fold. Queue an immediate `set` on the tween, raise its weight, and probe again at the same mix time. `settle` reconstructs the old stretch's value and stamps it as a read from this frame, so `move` reuses it and leaves the set pending. A silent general-path read leaves no reusable delta, so the newly audible read should apply the set.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/bare.ts, src/engine/lanes/crowd/crowd.ts
- size: function
- cause: sample stamps do not distinguish silent fills from actual reads
- confidence: sure

## Files read

src/engine/lanes/crowd/rows.ts
src/engine/lanes/crowd/sample.ts

<!-- done: 5 findings, files read: 2 -->
