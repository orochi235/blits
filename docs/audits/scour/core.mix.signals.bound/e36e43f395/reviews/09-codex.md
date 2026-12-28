## An unrelated input change reruns a laned blend's selector
- where: src/engine/mix/signals/blend.ts:148 (revision)
- scenario: Warm up a laned blend whose selector reads one slider level. Set a different level that the selector does not read, then probe the same subject without syncing. The lane path treats any increment of the global input counter as a new selector revision, so it calls the selector again. The general path walks the selector's reporters and reuses the read for this sequence. The blend promises one read per subject and frame until one of its inputs changes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: lane revision counts unrelated input reports
- confidence: sure

## Moving a ball along an unused axis invalidates a blend selector
- where: src/engine/mix/signals/around.ts:66 (watchBalls)
- scenario: Share a 3D ball between two mixes, one plotted in 2D and the other in 3D. In the 2D mix use an `around` selector wrapped with a keep-backed counter, with the `around` signal listed as its dependency. Probe a subject, move only the ball's z coordinate for the 3D mix, and probe the 2D subject again without syncing. Although a 2D ball ignores z, the watcher invalidates the cached selector and advances the counter a second time.
- evidence: read
- severity: low
- fix:
- size: function
- cause: geometry watcher compares axes the source does not read
- confidence: sure

## A finder can admit a newly placed subject using an index returned while vacant
- where: src/engine/mix/signals/bound.ts:201 (findOnce)
- scenario: Place two subjects, then drop the second one without history. Let a finder whose list still contains the dropped subject's index run by probing the first subject. Finder indices that nobody holds are documented to be skipped, but the bound stamps the vacant index because it is below the index high-water mark. Place a different subject in the freed index and probe it before syncing, with lanes disabled. Placement keeps the same frame, so the new subject inherits the stale mark and can contribute even though the finder never found it.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/places.ts
- size: function
- cause: finder stamps vacant indices
- confidence: sure

## The bound diagnostic reads state-dependent weights with undefined patch state
- where: src/engine/mix/signals/bound-check.ts:49 (check)
- scenario: Cue a patch with a `state` initializer that sets an enabled flag and a signal that narrows `setting.state`, returning 1 for enabled state and 0 when state is missing. Give it a bound that excludes a nearby enabled subject and probe enough frames for the development diagnostic to sample that subject. The diagnostic's synthetic setting leaves state undefined, so it sees 0 and misses the clipping. The same signal given its normal first-sample setting sees initialized patch state and returns 1.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synthetic setting omits initialized state
- confidence: sure

## Files read

src/engine/mix/signals/around.ts
src/engine/mix/signals/blend.ts
src/engine/mix/signals/bound-check.ts
src/engine/mix/signals/bound.ts

<!-- done: 4 findings, files read: 4 -->
