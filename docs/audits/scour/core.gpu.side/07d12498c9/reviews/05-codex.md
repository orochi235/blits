## Relisting can bypass the staging ring without a bound
- where: src/gpu/readback.ts:202 (Readback.read)
- scenario: Register successive subject lists and start a read after each without awaiting GPU completion. The first three reads occupy the ring. Each subsequent subjects-and-read call forgets its held copy and allocates another full staging buffer. Repeating the calls while the GPU is behind grows the allocation and copy backlog with every list, defeating the bound and skip behavior.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: uncapped one-off allocation after invalidation
- confidence: sure

## Device loss leaves the closed GPU side retaining its working buffers and compiled kernels
- where: src/gpu/side.ts:123 (GpuSide.lost)
- scenario: A host keeps a mix running on the CPU after its GPU device is lost. The mix still owns the GPU side through gpuOf, and the side still holds its working buffers, the bind group, the uploaded subject list and compiled kernels until the host closes the mix. The loss path can drop those references as part of teardown without issuing destroy calls on the lost device.
- evidence: read
- severity: medium
- fix: src/gpu/buffers.ts
- size: function
- cause: incomplete loss teardown
- confidence: sure

## Twin checks attribute a shared channel's discrepancy to the first fresh runner
- where: src/gpu/twins.ts:59 (compare)
- scenario: Cue two new shader patches on a sum channel, with a correct WGSL/JS pair first and a discrepant pair second. The comparison sees their combined output, blames the correct first runner and marks both checked. It should identify a discrepancy in the fold without blaming a runner the comparison cannot isolate.
- evidence: read
- severity: low
- fix:
- size: function
- cause: attribution from aggregate output
- confidence: sure

## Twin checks retain keys for every shader runner ever checked
- where: src/gpu/twins.ts:100 (Twins)
- scenario: A long-lived development mix replaces edited shader patches with new shaderPatch instances as a user iterates. Each instance has a fresh runner key. Even after old voices go away and their kernels are evicted, checked keeps their keys, and closing a side held by the host does not clear them.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: design
- cause: unbounded string-keyed check history
- confidence: sure

## A failed dispatch can leave the previous frame eligible for readback
- where: src/gpu/side.ts:263 (GpuSide.refresh)
- scenario: Sync and read a shader channel successfully. Touch the mix and let fieldsOf throw during the next fold, as the retryable fields callback in test/gpu-readback.test.ts does. Touch again and read after the callback recovers. Touch starts a frame without advancing seq, so the read can return the old copy across an intervening frame that folded nothing. It should return the recovered fold.
- evidence: read
- severity: low
- fix: src/gpu/readback.ts
- size: line
- cause: failure path keeps readback history live
- confidence: sure

## Frames that never dispatch advance per-subject signal time
- where: src/gpu/side.ts:283 (GpuSide.dispatch)
- scenario: Use the per-subject dt signal pattern from test/gpu/signals.gpu.ts and call channel on several frames while the initial kernel compiles, without probing on the CPU. Once the kernel is ready, the first fold receives dt from the last unsuccessful attempt. The first actual sample should count from the voice's start, like a CPU sample of a subject that has not been probed.
- evidence: read
- severity: medium
- fix: src/gpu/reads.ts
- size: design
- cause: signal read timing committed before fold selection
- confidence: sure

## Closing mixes accumulates device-loss handlers on a shared device
- where: src/gpu/side.ts:118 (GpuSide.watchLoss)
- scenario: Reuse one GPUDevice across scene changes and create and close a GPU mix each time. Each side adds a callback to the same unresolved device.lost promise, and close leaves that reaction attached. WeakRef allows the side to be collected but the callback and WeakRef still accumulate until the device is lost.
- evidence: read
- severity: low
- fix:
- size: design
- cause: one uncancellable promise reaction per mix
- confidence: sure

## Pending twin checks outlive explicit side close
- where: src/gpu/side.ts:132 (GpuSide.close)
- scenario: Close a development mix immediately after its first GPU dispatch while the twin staging map is pending. Close destroys the side's drawing and readback buffers but leaves the twin staging buffer alive until the map settles. A successful late map can still compare values and warn after teardown.
- evidence: read
- severity: low
- fix: src/gpu/twins.ts
- size: design
- cause: twin staging lifetime is owned only by map completion
- confidence: sure

## Closing a GPU mix makes gpuOf throw for a mix made by the GPU engine
- where: src/gpu/engine.ts:45 (gpu)
- scenario: A renderer uses the documented gpuOf(m).channel(name) each frame and makes a last call after m.close(). Close deletes the GPU side lookup, so gpuOf throws as if the mix came from a different engine. A renderer that obtained the side before close gets null for the same call. The documented lookup for GPU-made mixes should expose the side's closed behavior consistently.
- evidence: read
- severity: low
- fix:
- size: function
- cause: engine identity stored in the deleted side entry
- confidence: sure

## The documented device request dereferences a nullable adapter
- where: src/gpu/engine.ts:21 (GpuOptions)
- scenario: Copy the documented device expression into a strict TypeScript WebGPU app. requestAdapter can return null, so the chained requestDevice access fails type checking. On a system that exposes WebGPU but cannot supply an adapter, the JavaScript expression also throws before it can construct the engine.
- evidence: read
- severity: low
- fix:
- size: line
- cause: device example omits the adapter availability check
- confidence: sure

## Files read

src/gpu/engine.ts
src/gpu/readback.ts
src/gpu/side.ts
src/gpu/twins.ts
src/gpu/webgpu.ts

<!-- done: 10 findings, files read: 5 -->
