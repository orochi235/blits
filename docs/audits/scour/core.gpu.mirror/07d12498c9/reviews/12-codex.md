## A failed fold can leave a detached mirror watching a shared patch after GPU teardown
- where: src/gpu/mirror.ts:182 (Mirror.prepare)
- scenario: Cue the same tween patch on two GPU voices and let its subject-dependent `ms` callback throw during a pending retarget. The first mirror was detached and removed from the mirror map when the second was constructed, but it takes the watch back in `prepare` before running the callback. The throw aborts the fold before the second mirror takes the watch again. Closing the GPU side or replacing its subjects then detaches only the still-tracked second mirror, leaving the patch's listener retaining the first mirror and its rows and subjects.
- evidence: read
- severity: medium
- fix: src/gpu/mirrors.ts
- size: design
- cause: detached mirror reacquires the watch outside the teardown registry
- confidence: sure

## Length-based settle can snap a vector spring straight to its target at release
- where: src/gpu/run-row.ts:75 (putRun)
- scenario: Cue a vector spring from `[0.6, 0.80000001]` to `[0, 0]` with zero velocity, `settle: 1`, and `settleBy: 'length'`. The CPU sees a distance greater than 1 and shows the release position. The row packs the components separately and carries no information about the f64 length test because the length mode stores settle as a negative number. The shader's f32 sum of squares and square root yield 1, so it snaps to the target on the release frame.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/closed.ts
- size: design
- cause: release settle decision recomputed from rounded vector components
- confidence: sure

## Unregistering the last GPU subjects leaves the last fold's voice owners retained
- where: src/gpu/region.ts:25 (Regions)
- scenario: Fold a GPU voice naming a list of object subjects, end and drop the voice, and unregister the subjects with `side.subjects([], fieldsOf)` before another fold. Keep the mix open. Regions still strongly references the departed voice and its packed values, so it can retain the named subject list. Empty registration bypasses frame placement, which would discard the old owners, and only closing the GPU side clears the cache.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: line
- cause: subject teardown bypasses packed-region eviction
- confidence: sure

## A staggered GPU motion takes a subject's starting position while the subject is still hidden
- where: src/gpu/numbering.ts:38 (Numbering.constructor)
- scenario: Register A and B for a spring with `from: subject => subject.x`, with A starting at 0 ms and B staggered by 300 ms. Fold A at 0 ms, then update B's input position from 10 to 40 before its delay expires. The first fold initialized and cached B's run at 10 even though it could only show A. When B first shows at 300 ms, the GPU starts it at 10. The CPU path skips sampling B before its start and starts it at 40. The eager cache can also make a subsequent CPU probe on the GPU-backed mix reuse the stale start.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts, src/gpu/prepare.ts
- size: design
- cause: first-stretch initialization checks reach without checking the subject's clock
- confidence: sure

## A GPU-only motion can keep obsolete versions of its current stretch indefinitely
- where: src/gpu/mirror.ts:236 (Mirror.prepare)
- scenario: With in-memory history enabled, commit several timed tween retargets, then insert a recently issued retarget before the current stretch while those older stretches are still in range. The insertion rebuilds the current stretch and keeps its previous version. Advance until the older stretches are pruned: they expire according to the original current stretch's release and issue times, while its previous version expires according to the later insertion's issue time. Once the OLDER flag clears, the mirror stops visiting this subject on ordinary folds. Even after history passes the insertion, it retains the previous version until another edit or drop. A normal CPU sample still runs version pruning on the current stretch.
- evidence: read
- severity: low
- fix: src/values/motion/motions.ts
- size: design
- cause: mirror work tracks only pending changes and older stretches, omitting current-stretch versions
- confidence: sure

## Files read

src/gpu/anchors.ts
src/gpu/mirror.ts
src/gpu/numbering.ts
src/gpu/region.ts
src/gpu/run-row.ts

<!-- done: 5 findings, files read: 5 -->
