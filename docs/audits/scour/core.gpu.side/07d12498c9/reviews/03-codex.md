## A live device retains closed mixes through its loss promise
- where: src/gpu/side.ts:106 (GpuSide constructor)
- scenario: Reuse one device while creating and closing mixes as views mount and unmount → each pending loss callback retains its side, the mix, and the registered subjects until the device is lost. Closing a mix should release it during normal device reuse.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: pending device loss callback captures the side
- confidence: sure

## Small twin samples probe only the first registered subject
- where: src/gpu/twins.ts:26 (sample)
- scenario: Register two subjects and use a shader whose GPU and CPU implementations agree on the first and diverge on the second → both generated indices are zero and the set collapses them, so the check misses the mismatch even though its budget is 16 subjects.
- evidence: read
- severity: low
- fix:
- size: line
- cause: sample spacing uses the maximum count instead of the actual count
- confidence: sure

## Twin checks silently accept finite versus nonfinite mismatches
- where: src/gpu/twins.ts:53 (compare)
- scenario: A CPU runner returns NaN for a sample that the GPU computes as a finite value → subtraction yields NaN and the tolerance comparison is false, so the twin check gives no warning. A finite GPU value versus an infinite CPU value also goes unreported because both sides of the threshold comparison are infinite.
- evidence: read
- severity: low
- fix:
- size: line
- cause: tolerance arithmetic assumes finite operands
- confidence: sure

## A caller can corrupt the source of subsequent reads by modifying a returned array
- where: src/gpu/readback.ts:337 (Readback.copy)
- scenario: Await a bare read, then edit its Float32Array for host-side processing and read the same channel into a separate array → the second read copies the edited values instead of the GPU output. The first caller's public array also serves as the held shot's source.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: public read values alias the internal copy source
- confidence: sure

## Invalid channel reads can grow the wanted set indefinitely
- where: src/gpu/readback.ts:161 (Readback.turn)
- scenario: Poll changing channel names on a mix with no eligible GPU voices or no registered subjects → no fold sets last, every turn returns before clearing wanted, and every failed read adds a name. Advancing frames and registering subjects do not clear the accumulated names.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: function
- cause: unsuccessful reads register demand that survives indefinitely without a fold
- confidence: sure

## Readback reuses a fold across an intervening frame that folded nothing
- where: src/gpu/side.ts:237 (GpuSide.refresh)
- scenario: Fold a channel, cue an unsupported CPU patch that takes away the sole GPU channel, then stop that patch before the next sync. Read when the channel returns within one transport sequence → the read picks the held fold from before the CPU-only frame. The documented fallback after a frame that folded nothing is to read the current fold.
- evidence: read
- severity: medium
- fix: src/gpu/readback.ts
- size: function
- cause: failed dispatch leaves the previous successful fold eligible for readback
- confidence: sure

## Repeated on-demand reads can allocate unbounded staging buffers when the GPU falls behind
- where: src/gpu/readback.ts:193 (Readback.read)
- scenario: Read after every few syncs while maps remain pending → the prior shot ages out of the sequence window and each read takes a new loose buffer after the three ring slots fill. An application issuing reads without awaiting them can grow the number of live buffers, promises, and queued copies indefinitely instead of skipping copies under load.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: on-demand copies bypass the ring capacity without a fallback limit
- confidence: sure

## A twin check can blame a different shader and suppress its later warning
- where: src/gpu/twins.ts:41 (compare)
- scenario: Cue two new shader runners in one fold, one correct on x and one wrong on y → the mismatch on y consumes the warning slot of the first runner. If both runners mismatch on different channels, only one warning appears, and both runners are marked checked.
- evidence: read
- severity: low
- fix:
- size: function
- cause: every output is reported against the first new runner
- confidence: sure

## A browser GPUDevice fails the advertised structural type
- where: src/gpu/webgpu.ts:72 (GpuDevice.createBindGroupLayout)
- scenario: Pass the result of a TypeScript WebGPU adapter's requestDevice() directly to gpu({ device }) → a real createBindGroupLayout accepts an iterable of entries whose buffer type is the WebGPU string union. The library accepts an array with an arbitrary string. Neither descriptor is assignable to the other, so method bivariance cannot make the device structurally compatible.
- evidence: read
- severity: medium
- fix: src/gpu/compile.ts
- size: line
- cause: bind group layout descriptor widens the buffer type to arbitrary strings
- confidence: likely

## ready keeps reporting the result of a different kernel when a cached kernel is selected
- where: src/gpu/side.ts:136 (GpuSide.ready)
- scenario: Compile a working kernel for one subject, get a rejection compiling for two subjects, then register one subject again and call channel(). The cached one-subject kernel successfully folds, but awaiting ready still rejects with the two-subject compile error. Switching back to a cached failed kernel after a successful compile gives the inverse result.
- evidence: read
- severity: medium
- fix: src/gpu/kernels.ts
- size: function
- cause: the readiness promise changes only on cache misses
- confidence: sure

## Development twin sampling runs unrelated CPU patch side effects
- where: src/gpu/twins.ts:35 (sample)
- scenario: Fold an eligible GPU shader on x while a stateful CPU patch on y reaches the same subjects. Ask only for channel('x') → the first GPU twin check runs ordinary probe calls over the full pose, stepping the CPU patch on the sampled subjects even though the caller never requested a CPU read. Those extra state changes are absent in production and affect subsequent CPU reads.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: diagnostics sample through the live full-pose probe path
- confidence: sure

## Files read
src/gpu/engine.ts
src/gpu/readback.ts
src/gpu/side.ts
src/gpu/twins.ts
src/gpu/webgpu.ts
<!-- done: 11 findings, files read: 5 -->
