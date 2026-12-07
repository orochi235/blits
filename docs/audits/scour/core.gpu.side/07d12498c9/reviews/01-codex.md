## Small subject lists leave most subjects out of the twin check
- where: src/gpu/twins.ts:28 (sample)
- scenario: Register four subjects and have a shader disagree with its CPU patch on subject 3 → the four candidate picks all round to 0, so only subject 0 is checked. Lists of up to sixteen should check every subject.
- evidence: read
- severity: medium
- fix: src/gpu/twins.ts
- size: line
- cause: fixed sample denominator
- confidence: sure

## The twin check misses non-finite disagreements
- where: src/gpu/twins.ts:53 (compare)
- scenario: A shader returns NaN for a subject whose CPU patch returns 1 → the absolute difference is NaN and the comparison is false. A CPU infinity also makes the tolerance infinite, hiding a finite GPU result. The check should warn when the CPU and GPU disagree in these cases.
- evidence: read
- severity: medium
- fix: src/gpu/twins.ts
- size: line
- cause: tolerance applied to non-finite values
- confidence: sure

## A refold in the current frame can leave readback on the superseded fold
- where: src/gpu/readback.ts:188 (read)
- scenario: Read a channel just after registering subjects, then change a watched per-subject input and read again before the next sync → the side refolds, but readback accepts the first copy solely because its frame matches. The second read should use the last fold in that frame when answering from the current frame.
- evidence: read
- severity: medium
- fix: src/gpu/readback.ts
- size: function
- cause: cached copy keyed by frame without fold identity
- confidence: sure

## Closing a mix leaves its GPU side subscribed for the lifetime of a shared device
- where: src/gpu/side.ts:106 (GpuSide constructor)
- scenario: Repeatedly mount and close mixes on one long-lived device → each unresolved loss handler still captures its side, which retains the mixer, subject list, and fields callback. Closed mixes should become collectible while the device remains usable.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: permanent per-side device-loss promise reaction
- confidence: sure

## Ready can reject for a kernel the current fold no longer needs
- where: src/gpu/side.ts:136 (ready)
- scenario: Compile a working configuration, add a shader that causes compilation to fail, then remove that voice and fold on the cached working kernel again → ready still returns the failed configuration's promise. It should report the now-current kernel as ready.
- evidence: read
- severity: medium
- fix: src/gpu/kernels.ts
- size: function
- cause: readiness updated only on cache misses
- confidence: sure

## The WebGPU device interface rejects the browser device it documents
- where: src/gpu/webgpu.ts:72 (GpuDevice.createBindGroupLayout)
- scenario: Pass the result of a typed browser requestDevice() directly to gpu() → native bind group layout entries allow an optional buffer and restrict its type to GPUBufferBindingType, while GpuDevice requires a buffer with an unrestricted string. Neither descriptor is assignable to the other, so the method's structural compatibility fails and the documented call needs a cast.
- evidence: read
- severity: medium
- fix: src/gpu/webgpu.ts, src/gpu/compile.ts
- size: function
- cause: structural descriptor diverges from WebGPU
- confidence: sure

## An intervening frame with no GPU output can leave old readback visible
- where: src/gpu/side.ts:238 (refresh)
- scenario: Read a GPU channel, add a CPU-only voice writing it and refresh so the frame folds nothing, then remove that voice and read the restored channel within the same transport tick → the earlier held values still qualify by sequence and are returned. The read contract calls for the current fold after a frame with no fold to copy.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/readback.ts
- size: function
- cause: empty refresh leaves prior fold and held copies eligible
- confidence: sure

## A rejected kernel can leave CPU fallback with no reason
- where: src/gpu/side.ts:273 (dispatch)
- scenario: Cue a shader whose WGSL fails compilation in a mix with no stand-in, then call channel() and reasons() after ready rejects → channel returns null, but reasons remains empty because the otherwise eligible voice never received a fallback reason. A host using reasons() gets no explanation for the persistent fallback.
- evidence: read
- severity: low
- fix: src/gpu/side.ts, src/gpu/kernels.ts
- size: function
- cause: compiling and failed kernels share the same unexplained null choice
- confidence: sure

## Twin checks conflate discrepancies from different runners
- where: src/gpu/twins.ts:41 (compare)
- scenario: First fold two new shader runners writing separate channels, with both GPU results disagreeing with their CPU patches → both warnings use the first runner as the deduplication key, so only the first discrepancy is reported. If only the second runner disagrees, the warning also consumes the first runner's warning identity.
- evidence: read
- severity: low
- fix: src/gpu/twins.ts, src/gpu/side.ts
- size: function
- cause: every discrepancy in a fold shares one runner identity
- confidence: sure

## A read can deliver values after close while its result is still pending
- where: src/gpu/readback.ts:200 (read)
- scenario: Register a read and close the side from a later reaction to the same successful map promise → the map callback has resolved the internal copy and removed its close callback, but the public read's continuation is still queued. It returns values and can write into the caller's array after close, when the documented result for a still-pending read is null.
- evidence: read
- severity: low
- fix: src/gpu/readback.ts
- size: line
- cause: result delivery omits the closed-state check
- confidence: sure

## Files read

src/gpu/engine.ts
src/gpu/readback.ts
src/gpu/side.ts
src/gpu/twins.ts
src/gpu/webgpu.ts

<!-- done: 10 findings, files read: 5 -->
