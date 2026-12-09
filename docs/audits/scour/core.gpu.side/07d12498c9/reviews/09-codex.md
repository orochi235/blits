## A failed prefetch makes the first later read return null despite a copyable current fold
- where: src/gpu/readback.ts:365 (Readback.copy)
- scenario: Read a GPU channel, sync again, refresh with channel(), and let the automatically scheduled previous-frame map reject before calling read() again while the channel still folds. The prefetch has no takers, so it stays held with done=false. The new read accepts that failed shot and returns null; it could copy the current fold instead. A second read can recover because the first one finally evicts the failed shot.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: failed prefetch eviction depends on active readers
- confidence: sure

## Closing the GPU side during subject field collection leaves new GPU resources behind
- where: src/gpu/side.ts:424 (GpuSide.dispatch)
- scenario: A registered fieldsOf callback detects that its host has shut down, calls side.close(), and returns its field record. close() releases the resources and sets off, but the interrupted dispatch resumes, allocates buffers, and submits a fold. A later close() is a no-op, so those buffers escape explicit teardown.
- evidence: read
- severity: medium
- fix: src/gpu/buffers.ts
- size: design
- cause: side teardown is unguarded during an in-progress fold
- confidence: sure

## Readback can return a fold from before an intervening failed frame
- where: src/gpu/side.ts:277 (GpuSide.refresh)
- scenario: Read a successful shader fold, then call touch() and attempt a fold while fieldsOf throws, as in the recovery fixture in test/gpu-readback.test.ts. Call touch() again and read after the callback recovers. Both touches advance frame without advancing seq. The failed refresh skips the no-output cleanup, so the recovered read can return the old fold across the failed frame instead of copying the recovered fold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the refresh exception path preserves the old fold as a readback source
- confidence: sure

## When every channel goes to the CPU, ready can still report an obsolete compilation failure
- where: src/gpu/side.ts:310 (GpuSide.dispatch)
- scenario: Cue a shader with invalid WGSL on a kit with one GPU-capable channel, refresh, and observe ready reject. Replace that shader voice with a JS patch writing the same channel and refresh again. There are now no GPU channels and no kernel to await, but ready still rejects with the removed shader's error because the empty selection returns without unselecting.
- evidence: read
- severity: low
- fix:
- size: function
- cause: early dispatch exits leave the prior kernel selected
- confidence: sure

## Relisting while reads are pending bypasses the staging limit on every new list
- where: src/gpu/readback.ts:202 (Readback.read)
- scenario: A renderer reads GPU values after each subject-list update without awaiting earlier reads, as it can do while the GPU is behind. Each subjects() call forgets held shots while leaving their maps pending. Once all three ring slots are busy, every relist followed by read() finds no held copy and allocates another loose staging buffer, even while older ones are still mapping. Staging memory and pending GPU copies can grow with the backlog instead of skipping copies when saturated.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the on-demand allocation path has no outstanding-copy bound
- confidence: sure

## Checking one output of a runner suppresses later checks of its other outputs
- where: src/gpu/twins.ts:173 (Twins.after)
- scenario: Cue a shader patch writing x and y, with matching JS and WGSL for x and a discrepancy for y. While a JS-only voice also writes y, the GPU can fold x and the twin comparison sees only x. Once the JS-only voice leaves and y can fold, the same shader runner is already checked and the discrepancy on y goes unreported.
- evidence: read
- severity: low
- fix:
- size: design
- cause: check completion is keyed by runner without recording compared outputs
- confidence: sure

## A folded channel mismatch can be attributed to the wrong runner
- where: src/gpu/twins.ts:85 (compare)
- scenario: Two new shader runners contribute to one summed channel. The first agrees with its JS implementation and the second does not. The combined GPU and CPU values differ, but the warning uses the first matching fresh runner as its identity and asserts a runner-level disagreement. The aggregate comparison only establishes that the channel disagrees and cannot identify which runner caused it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: aggregate output comparison uses the first matching runner as its attribution key
- confidence: sure

## Files read

src/gpu/engine.ts
src/gpu/readback.ts
src/gpu/side.ts
src/gpu/twins.ts
src/gpu/webgpu.ts

<!-- done: 7 findings, files read: 5 -->
