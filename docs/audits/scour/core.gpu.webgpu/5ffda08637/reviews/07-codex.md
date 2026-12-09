## The stand-in gives shader callbacks a zero sample gap on every frame
- where: src/gpu/hosted.ts:169 (Hosted.values)
- scenario: Bring in a shader while an earlier kernel is available. Its JS sampler uses the public `Setting.dt` to distinguish a sample advancing from the voice's start from a zero-gap sample, for example returning phase when the gap is positive and 0 otherwise. Read at a positive phase on its first live frame after the start. A CPU probe supplies the positive gap from the subject's start, but the stand-in passes its permanently zero-initialized `dt` and folds 0. A shader setting that cannot supply live sample gaps should not advertise them, or the stand-in must supply the live gap.
- evidence: read
- severity: medium
- fix: src/gpu/shader-patch.ts
- size: design
- cause: hosted settings advertise a per-subject clock without tracking it
- confidence: sure

## The subject upload cache keeps the old subjects alive after device loss
- where: src/gpu/buffers.ts:73 (Buffers.subjects)
- scenario: Register a large list of subject objects, fold it, then lose the GPU device and continue using the same mix on the CPU. The loss path calls `GpuSide.release()`, which drops its registered list, but leaves `Buffers.uploaded.list` pointing to that list. The side stays reachable through the live mix and can never upload again. The old subjects stay retained until the mix itself closes.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: line
- cause: device loss bypasses upload-cache teardown
- confidence: sure

## GPU folds can request buffers above the device's allocation limit
- where: src/gpu/webgpu.ts:64 (GpuDevice.limits); src/gpu/buffers.ts:37 (Buffers.sized)
- scenario: Request a device with a storage binding limit above its configured `maxBufferSize`, then fold a large subject field or bind a large shader table whose byte size lies between those limits. The frame passes the binding-size checks and can attempt a buffer allocation that WebGPU rejects. The submission then exposes a channel backed by an invalid buffer instead of leaving that fold on the CPU. The rounding in `sized` likewise needs to respect both limits.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: function
- cause: allocation and binding limits are treated as the same limit
- confidence: likely

## The public channel buffer requires a cast to bind in a real render pass
- where: src/gpu/webgpu.ts:4 (GpuBuffer)
- scenario: Follow the engine guide and pass a non-null `gpuOf(m).channel('glow').buffer` to the `resource.buffer` of a native `GPUDevice.createBindGroup` call. TypeScript rejects it because the public `GpuBuffer` omits native fields such as `usage` and `mapState`. The site's Bree renderer already has to assert `on.buffer as GPUBuffer` to complete this operation.
- evidence: read
- severity: low
- fix: src/gpu/engine.ts, src/gpu/side.ts
- size: design
- cause: exported output erases the host device's concrete buffer type
- confidence: sure

## The public GPU lookup documentation omits its post-close throw
- where: src/gpu/engine.ts:59 (gpuOf)
- scenario: Obtain a GPU side, close the mix, then make a fresh `gpuOf(m).reasons()` call as suggested by the schema's description of an empty list after close. Fresh lookup throws because close removed the association. A side obtained before close gives the documented empty list. The public test requires the fresh lookup to throw, so the lookup docs and schema need to tell readers to retain the side if they want to inspect it after close.
- evidence: read
- severity: low
- fix: docs/schema.html
- size: line
- cause: documentation treats fresh lookup and an existing side as interchangeable after close
- confidence: sure

## Files read
src/gpu/buffers.ts
src/gpu/engine.ts
src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/mirrors.ts
src/gpu/prepare.ts
src/gpu/submit.ts
src/gpu/webgpu.ts

<!-- done: 5 findings, files read: 8 -->
