## A refused mix close still shuts down its GPU side
- where: src/gpu/engine.ts:45 (gpu)
- scenario: A patch callback calls its mix's close method during a CPU probe and catches the refusal. The wrapper removes the gpuOf entry and destroys the side before Mixer.close checks readDepth and throws. The mix stays attached but can no longer fold on the GPU. The refused close should leave both halves usable.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: GPU teardown precedes the close guard
- confidence: sure

## A rejected map can suppress retries for later control frames
- where: src/gpu/readback.ts:196 (Readback.read)
- scenario: On a live device a readback map is refused and resolves null. The failed shot stays held and its channel stays marked copied. With no sync, a control change starts a new frame without advancing the transport sequence. The turn sees nothing left to copy, and the read treats the failed shot as a recent copy and returns null again even though the current fold has the channel and staging is free. A failed map should stop qualifying as an available copy.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: failed shots remain eligible for reuse
- confidence: sure

## A read can return a superseded fold across multiple control changes
- where: src/gpu/readback.ts:196 (Readback.read)
- scenario: Read a channel after syncing, then make two handle changes, calling channel after each one to fold both control frames without syncing. The first turn consumes the outstanding read request. The second has none, so it leaves the first shot held. A read after the second change still returns the original shot because all three folds share a transport sequence. The intervening fold has already overwritten the output and was never copied, so the read should copy the current fold.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: transport sequence substitutes for fold identity
- confidence: sure

## Reading after repeated relists can allocate unbounded staging buffers
- where: src/gpu/readback.ts:202 (Readback.read)
- scenario: In a view that changes its visible subject list, register the new list and request its values without waiting for earlier reads. Once three maps are pending, each new registration drops the held shots, and its next read allocates another staging buffer outside the ring. A slow GPU can leave a growing queue of allocations. First reads after a relist need a bounded staging policy that preserves their subject order.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: missing backpressure for loose staging buffers
- confidence: sure

## A field callback error escapes read synchronously
- where: src/gpu/side.ts:216 (GpuSide.read)
- scenario: Use the temporarily throwing fieldsOf callback covered by the failed-fold retry test and call read('y') instead of channel('y'). The error escapes before read returns a promise, so a caller using the documented asynchronous API cannot handle it through the result. The documented never-rejecting read should return a promise resolving null and allow a retry.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fallible refresh outside the read failure path
- confidence: sure

## Stand-in execution lets a shader callback change the mix during a read
- where: src/gpu/side.ts:321 (GpuSide.dispatch)
- scenario: Add a shader patch while a suitable previous kernel is available. Its JS at calls mix.touch(subject) while evaluating its result. A CPU probe refuses the write, but the stand-in calls at without entering the mix's read guard, so the touch runs while the GPU dispatch is preparing rows against its earlier frame state. Both execution paths should refuse the write before changing the mix.
- evidence: read
- severity: medium
- fix: src/gpu/hosted.ts
- size: function
- cause: hosted shader invocation bypasses read guard
- confidence: sure

## A twin mismatch can be attributed to a shader whose outputs agree
- where: src/gpu/twins.ts:59 (compare)
- scenario: Cue two new shader patches on the same sum channel. The first computes the same value on CPU and GPU and the second differs. The check compares the final sum, blames the first fresh writer and records both runners as checked. The final sum shows disagreement on the channel but cannot identify which shader disagreed.
- evidence: read
- severity: low
- fix:
- size: design
- cause: aggregate comparison attributed to the first writer
- confidence: sure

## Twin checks retain every shader key ever checked
- where: src/gpu/twins.ts:100 (Twins)
- scenario: In a long-lived development mix, create and play a fresh shaderPatch for each shader edit and let the check complete. Each patch has a unique runner key. Even after its voice ends and its kernel is evicted, the checked set retains its key for the lifetime of the side. The diagnostic cache should age out or allow collection of checks for unreachable runners.
- evidence: read
- severity: low
- fix:
- size: design
- cause: unbounded cache of string keys
- confidence: sure

## Closing a side leaves its pending twin staging buffers alive
- where: src/gpu/twins.ts:78 (compare)
- scenario: Start a development mix's first successful fold and close it before the twin map settles. Close destroys the readback ring and draw buffers but has no access to the separate twin staging buffer. The map can later run the comparison and emit a warning for the closed mix, and the staging buffer stays alive until it settles. Close should cancel the diagnostic and release its buffer.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: design
- cause: diagnostic staging lifetime is detached from side teardown
- confidence: sure

## Files read

src/gpu/engine.ts
src/gpu/readback.ts
src/gpu/side.ts
src/gpu/twins.ts
src/gpu/webgpu.ts

<!-- done: 9 findings, files read: 5 -->
