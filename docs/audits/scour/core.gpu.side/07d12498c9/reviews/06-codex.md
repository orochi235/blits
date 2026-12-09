## A close refused inside a read still tears down the GPU side
- where: src/gpu/engine.ts:43 (gpu)
- scenario: In a GPU mix's CPU patch callback, call the documented mix.close() method and catch the error → the wrapper has already removed the side from gpuOf and destroyed its buffers before Mixer.close refuses the call. The mix remains registered, but later GPU reads cannot use its side. A refused close should leave both halves usable.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: GPU teardown runs before the stock close guard
- confidence: sure

## GPU read throws synchronously when a subject field callback fails
- where: src/gpu/side.ts:216 (GpuSide.read)
- scenario: Use the field callback from the failed-fold retry test in test/gpu-readback.test.ts, and call read('y') while it throws 'fields unavailable' → refresh rethrows before read returns a promise. The public read contract promises a null result and no rejection, so a caller attaching a promise handler never gets that promise.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unhandled refresh exception at the asynchronous API boundary
- confidence: sure

## Relisting while maps are pending bypasses the staging ring indefinitely
- where: src/gpu/readback.ts:201 (Readback.read)
- scenario: A host with a changing particle list calls subjects(), sync(), and read('position') each frame without awaiting the previous read. With three maps outstanding, each subjects() forgets the held shots. Each subsequent read sees no held shot and allocates another loose staging buffer, even if the device is still behind. The pending copies and their buffers grow with the backlog instead of applying the ring's backpressure.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: the no-held-copy path allocates outside the ring with no global bound
- confidence: sure

## A failed first read stays cached even after the staging slot recovers
- where: src/gpu/readback.ts:193 (Readback.read)
- scenario: Adapt the read-out failure in test/gpu-readback-ring.test.ts to a first read of a folded channel. After getMappedRange or the copy-out throws once, retry on the same fold, and again on the next frame → the failed held shot still satisfies the cache lookup, and the copied flag prevents the next turn from copying that fold while it is available. The retries resolve null even though the staging slot is free and the output is valid.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unsuccessful shots are marked copied and eligible for reuse
- confidence: sure

## Twin warnings blame the first new runner writing a shared channel
- where: src/gpu/twins.ts:59 (compare)
- scenario: Cue two new shader patches that add to the same sum channel, one with matching WGSL and JS and one with mismatched values. Put the correct patch first. The comparison sees the aggregate mismatch, warns that the correct patch disagrees with its JS, and marks both runners checked. The diagnostic should identify the channel and its participating runners unless it can isolate the culprit.
- evidence: read
- severity: low
- fix:
- size: function
- cause: a folded channel difference is attributed to the first matching runner
- confidence: sure

## Closing a side leaves in-flight twin readbacks alive
- where: src/gpu/twins.ts:55 (compare)
- scenario: Use the first-fold setup in test/gpu-twins.test.ts and close the mix before settling the pending twin map. The twin staging buffer isn't owned by side teardown, so it stays alive until its map settles and can emit a warning after close. Closing should retire the diagnostic buffer and suppress its callback.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: design
- cause: twin staging ownership is confined to the map callback
- confidence: sure

## Development twin checks keep every transient shader key for the life of a side
- where: src/gpu/twins.ts:100 (Twins)
- scenario: A long-lived development mix repeatedly cues and replaces shaderPatch instances generated from edits, each of which gets a distinct shader key. Once each check completes, its key stays in checked even after the patch is gone and the bounded kernel cache has evicted its kernel. The bookkeeping should be collectible with the runner or bounded.
- evidence: read
- severity: low
- fix:
- size: function
- cause: successful checks accumulate in an unbounded string set
- confidence: sure

## GPU weight callbacks can change the mix during a fold
- where: src/gpu/side.ts:283 (GpuSide.dispatch)
- scenario: Use a per-subject weight callback like the one in test/gpu-reads-dt.test.ts and have it call mix.touch(subject) to invalidate a field. GPU dispatch invokes the signal outside a mix read guard, so the touch advances the frame after refresh captured its cache keys and while dispatch is using its selected voices. The CPU read refuses the same call before it changes anything, as required by the callback rule.
- evidence: read
- severity: medium
- fix: src/gpu/reads.ts, src/gpu/hosted.ts, src/gpu/weight.ts
- size: function
- cause: GPU fold callbacks run outside the mix read guard
- confidence: sure

## Frames that submit nothing advance GPU weight signal timing
- where: src/gpu/side.ts:283 (GpuSide.dispatch)
- scenario: Cue a looping wave with a per-subject weight that depends on setting.dt, as exercised in test/gpu-reads-dt.test.ts. At 5 ms request its channel while the first kernel is compiling and do not probe on the CPU. Once the kernel is ready, request the channel at 10 ms. The first submitted fold counts dt from the discarded sample at 5 ms, where the engine did not actually fold or meet the subject. Its first read should count from the voice's origin, as a first CPU probe at 10 ms does.
- evidence: read
- severity: medium
- fix: src/gpu/reads.ts
- size: design
- cause: signal clocks are committed before a fold can submit
- confidence: sure

## Device loss leaves the last uploaded subject list and GPU cache attached
- where: src/gpu/side.ts:123 (GpuSide.lost)
- scenario: Register a large grid, fold it, then lose the device and keep the mix alive for CPU fallback. release() clears the side's list, but Buffers retains the same list in uploaded along with the bind group and buffers. Kernels also retains the compiled pipeline cache. Even replacing the CPU scene cannot release those references while the mix lives. Device loss should drop the unusable objects and their subject references.
- evidence: read
- severity: medium
- fix: src/gpu/buffers.ts
- size: function
- cause: loss skips the buffer and kernel cache cleanup paths
- confidence: sure

## Files read
src/gpu/engine.ts
src/gpu/readback.ts
src/gpu/side.ts
src/gpu/twins.ts
src/gpu/webgpu.ts

<!-- done: 10 findings, files read: 5 -->
