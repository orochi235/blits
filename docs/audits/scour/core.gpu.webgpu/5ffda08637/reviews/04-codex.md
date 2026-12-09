## A fresh motion targeting none of the registered subjects recurses until the stack overflows
- where: src/gpu/prepare.ts:107 (prepare)
- scenario: Register a nonempty GPU subject list, then cue a fresh scalar tween with a target predicate that currently excludes the entire list. The mirror has no reachable subject from which to learn its axes, so the motion keeps n = -1 and the mirror has stride 0. prepare invalidates the otherwise valid scalar runner. dispatch immediately retries, packing the same runner and rebuilding the same zero-stride mirror until channel() throws. The voice should contribute nothing to those subjects and their channels should still fold.
- evidence: read
- severity: medium
- fix: src/gpu/mirror.ts, src/gpu/side.ts
- size: function
- cause: unknown motion width treated as a resolved mismatch without progress on retry
- confidence: sure

## A hosted shader runs a state initializer before refusing the sample
- where: src/gpu/hosted.ts:106 (Hosted.setting.keep)
- scenario: While a new shader kernel compiles, its JS at uses the documented setting.keep(owner, init) to initialize a per-subject record. The stand-in calls init and discards the record, then refuses the voice. A CPU fallback probe of the same voice and subject calls init again. An initializer accounting for allocations or initializations sees two calls, where only the CPU sample should initialize the record.
- evidence: read
- severity: low
- size: function
- cause: speculative keep executes the initializer without a record
- confidence: sure

## GPU channel buffers require casts to bind in typed WebGPU renderers
- where: src/gpu/webgpu.ts:4 (GpuBuffer)
- scenario: Take gpuOf(m).channel('x') and pass its buffer as the resource buffer in a native GPUDevice.createBindGroup call. Although the object is a native GPUBuffer at runtime, its declared type lacks fields such as usage, label and mapState, as well as the WebGPU brand in TypeScript WebGPU declarations. The documented draw-from-buffer path needs a cast even with a native device. A caller using the native device should receive a buffer type assignable to the native binding descriptor.
- evidence: read
- severity: low
- fix: src/gpu/engine.ts, src/gpu/side.ts
- size: design
- cause: the structural subset for internal operations is also the public output type
- confidence: sure

## Buffer growth can produce an unbindable size on a device with an unaligned storage limit
- where: src/gpu/buffers.ts:38 (Buffers.sized)
- scenario: Request a supported maxStorageBufferBindingSize of 150000001 bytes on a native device, then fold a shader table whose packed data uses 140000000 bytes. The payload fits, but growth rounds up to the next power of two and clamps to 150000001. bind() binds the entire allocation, so WebGPU rejects the storage binding because its size is not divisible by four. The allocation should leave a four-byte-aligned binding that covers the payload.
- evidence: read
- severity: low
- size: line
- cause: growth caps capacity at an unaligned binding limit
- confidence: sure

## Closing a GPU mix makes gpuOf report that the GPU engine did not create it
- where: src/gpu/engine.ts:42 (gpu)
- scenario: A renderer resolves its GPU side from a captured mix on each draw. One draw is already queued when the mix closes. If the renderer retained the side, channel() returns null as documented for a closed side. Looking it up with gpuOf(m) on that same draw instead throws the error reserved by its documentation for mixes made by another engine. The accessor and teardown contract should agree for a closed GPU mix.
- evidence: read
- severity: low
- size: line
- cause: teardown deletes the engine association used by the accessor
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
