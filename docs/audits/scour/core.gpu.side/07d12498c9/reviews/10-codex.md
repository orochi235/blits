## A failed fold can leak an earlier frame's values into the next successful read
- where: src/gpu/side.ts:287 (GpuSide.refresh)
- scenario: Read a shader channel successfully, then call `touch()` and read while the registered fields callback temporarily throws, as in the recovery fixture in `test/gpu-readback.test.ts`. Touch again and read after the callback recovers. The failed refresh skipped the no-output cleanup and touches do not advance the transport sequence, so the recovered read can return the old fold across a frame that had no output. It should read the recovered fold.
- evidence: read
- severity: medium
- fix: src/gpu/readback.ts
- size: function
- cause: refresh failure leaves the preceding readback source eligible
- confidence: sure

## A read can reuse a copy older than the previous fold even when staging is free
- where: src/gpu/readback.ts:195 (Readback.read)
- scenario: Read a shader channel with a field value of 1. Change the field to 2, call `touch()`, and request only `channel()`. Change it to 3, touch again, and request only `channel()`, then read the channel. The second turn had no outstanding want, so it did not copy the fold with value 2. The read finds the held value 1, which still qualifies by sequence because neither touch advanced it. The previous fold is already unavailable, so this read should copy the current fold with value 3.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: sequence recency does not identify which fold supplied a held copy
- confidence: sure

## Changing subject lists repeatedly bypasses the readback staging limit
- where: src/gpu/readback.ts:202 (Readback.read)
- scenario: A renderer replaces the registered list as the viewport moves and requests a read after each replacement. If map completions fall behind, the first three reads fill the ring. Every relist removes the held copy, so each subsequent first read allocates another staging buffer even while all previous maps remain pending. In-flight staging allocations should have a bound under repeated relists.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: design
- cause: one-off buffers bypass the ring whenever there is no held copy
- confidence: sure

## Clearing the subject list retains full-size CPU readback arrays
- where: src/gpu/readback.ts:267 (Readback.forget)
- scenario: Read a channel for a large registered list, let its map settle, then unregister every subject and keep the mix alive. Forgetting releases the held array into the spare cache and leaves existing spares there. Any old read still waiting can also return its array to that cache after the relist. Those old-list arrays remain allocated even if the side never has another subject to fold.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: readback reset returns arrays to a pool that outlives the registration
- confidence: sure

## GPU stack diagnostics allocate a staging buffer for every fold while maps lag
- where: src/gpu/stack-warnings.ts:20 (StackWarnings.after)
- scenario: In a development build, render a layered color channel whose stack usually fits. When the host dispatches several folds before earlier maps settle, every fold allocates and maps another staging buffer. A rule that never overflows never enters `reported`, so the diagnostic keeps adding in-flight buffers for as long as the producer stays ahead of the GPU. Diagnostic staging should have bounded backlog.
- evidence: read
- severity: medium
- size: design
- cause: the pending buffer set has no admission limit
- confidence: sure

## A stand-in kernel can exceed the device buffer limit after a relist
- where: src/gpu/side.ts:348 (GpuSide.dispatch)
- scenario: Compile a wide kernel over a small list, then register a larger list while a new voice leaves some of the old channels on the CPU. Choose a list size at which the narrower requested kernel fits, but the old kernel's full output does not. While the requested kernel compiles, the stand-in can give a shared channel, yet submission allocates space for all its outputs. The preflight checked only the requested layout, so `channel()` throws a range error instead of skipping the oversized candidate. An old kernel with more subject fields has the same problem before submission.
- evidence: read
- severity: medium
- fix: src/gpu/bounds.ts
- size: function
- cause: buffer limits are checked for the requested kernel instead of each actual candidate
- confidence: sure

## Ready can still reject after the mix no longer needs the failed kernel
- where: src/gpu/side.ts:322 (GpuSide.dispatch)
- scenario: Let a kernel for a shader voice fail to compile, then cue a CPU-only patch on every GPU-capable channel and request the new frame. The frame needs no GPU kernel, but the early return leaves `ready` pointing at the previous frame's rejection. With no kernel required, `ready` should resolve as it does after registering an empty list.
- evidence: read
- severity: low
- size: line
- cause: the no-eligible-channel exit leaves the previous kernel selected
- confidence: sure

## Different channel lists can suppress each other's fallback warning
- where: src/gpu/reasons.ts:37 (Reasons.note)
- scenario: In a development mix, use CPU-only voices whose patches write `['x', 'a,b']` and `['x', 'a', 'b']`, with the same GPU refusal for `x` listed first. Both warnings serialize their channels as `x,a,b`. The second set of channels is still present in `reasons()` but never gets its own warning.
- evidence: read
- severity: low
- size: line
- cause: the warning key joins channel names with an unescaped separator
- confidence: sure

## A stack diagnostic read failure escapes as an unhandled rejection
- where: src/gpu/stack-warnings.ts:32 (StackWarnings.after)
- scenario: A development fold queues an overflow flag read. If the map resolves and getting its mapped range then throws, the buffer is destroyed in `finally`, but the exception rejects the promise returned by the ignored `then` in `mapCopy`. The diagnostic should handle the failure without leaking a rejection to the host, as the regular readback does for a mapped-range failure.
- evidence: read
- severity: low
- fix: src/gpu/readback.ts
- size: function
- cause: the asynchronous diagnostic callback has cleanup but no exception handler
- confidence: likely

## Files read

src/gpu/readback.ts
src/gpu/reasons.ts
src/gpu/side.ts
src/gpu/stack-warnings.ts
<!-- done: 9 findings, files read: 4 -->
