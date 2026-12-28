## Reordering a patch's writes repeats the same CPU fallback warning
- where: src/gpu/reasons.ts:37 (Reasons.note)
- scenario: In development, cue a plain function patch with writes `['x', 'y']` on two sum channels and fold. Then cue a plain function patch with writes `['y', 'x']` and fold. Both leave the same channels on the CPU for the same reason, but each warns because the order changes the key.
- evidence: read
- severity: low
- fix: src/gpu/reasons.ts
- size: line
- cause: warning key depends on channel declaration order
- confidence: sure

## A cached stand-in can exceed the device's buffer limits
- where: src/gpu/side.ts:346 (GpuSide.dispatch)
- scenario: Compile a kernel for two scalar channels with a small subject list. Cue a plain function patch that keeps the second channel on the CPU, grow the list until one channel fits the device's storage limit and two do not, and call channel() while the one-channel kernel compiles. The size check at line 327 passes for the requested kernel. The selected cached stand-in still allocates both channels, so Buffers.sized throws instead of trying another stand-in or returning null. The same mismatch applies to fields carried only by the cached kernel.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/bounds.ts
- size: function
- cause: preflight checks the requested kernel's shape instead of each candidate's actual bindings
- confidence: sure

## Stack diagnostics can accumulate one pending GPU buffer per fold
- where: src/gpu/stack-warnings.ts:20 (StackWarnings.after)
- scenario: In a development render loop, fold an ordered color channel whose layer count stays within the limit. If frames arrive faster than the GPU can settle maps, every fold creates and submits another diagnostics staging buffer. With no overflow to mark the rule reported and no bound on pending maps, staging buffers and queued diagnostic work grow with the backlog.
- evidence: read
- severity: medium
- fix: src/gpu/stack-warnings.ts
- size: function
- cause: diagnostics allocate for every fold without an in-flight limit
- confidence: sure

## Readback can reuse values from before several touch frames
- where: src/gpu/readback.ts:196 (Readback.read)
- scenario: Pause a GPU mix with a shader that reads a subject field. Read the channel and let it map. Edit the field and call touch() and channel() twice, making two distinct folds without a sync. Then call read(). Both touches advance the frame without advancing the transport sequence. The first touch consumes the old read's demand, so the second turn has no demand to copy the intervening fold. The final read still returns the original values even with free slots. With the previous frame no longer available, it should copy the current fold.
- evidence: read
- severity: medium
- fix: src/gpu/readback.ts, src/gpu/side.ts
- size: function
- cause: transport sequence age cannot distinguish multiple host-created frames
- confidence: sure

## Repeated subject registration can bypass the readback ring limit
- where: src/gpu/readback.ts:202 (Readback.read)
- scenario: A render loop whose visible subject list changes each frame calls subjects() and starts a read for the new list without awaiting earlier frames' reads. Once the three ring slots are busy, each subjects() clears the held copy and the first read for the new list allocates another loose buffer. When the GPU falls behind, the number of staging buffers can grow on every frame.
- evidence: read
- severity: medium
- fix: src/gpu/readback.ts
- size: design
- cause: first-read fallback bypasses the staging limit after every relist
- confidence: sure

## An all-CPU frame keeps the previous kernel's readiness promise
- where: src/gpu/side.ts:322 (GpuSide.dispatch)
- scenario: Start compiling a GPU kernel for a mix with one sum channel. Before compilation settles, cue a plain function patch writing that channel and call channel() again. The channel now stays on the CPU, but ready still waits on the obsolete kernel and can reject if its compilation fails. A fold requiring no kernel should clear readiness as subjects([]) does.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: line
- cause: no-channel exit leaves the old kernel selected
- confidence: sure

## Closing the GPU side from a target callback can start compilation after teardown
- where: src/gpu/side.ts:309 (GpuSide.dispatch)
- scenario: Cue a GPU-capable patch with a target callback that calls side.close() when first asked about a registered subject, then call channel(). Eligibility asks for the target and the callback closes the side. Dispatch resumes through kernel selection and can submit a new pipeline compile and replace ready after close. The guard after the field upload is too late to prevent those effects.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: function
- cause: fold checks closure only at entry and after subject field upload
- confidence: sure

## Files read

src/gpu/readback.ts
src/gpu/reasons.ts
src/gpu/side.ts
src/gpu/stack-warnings.ts

<!-- done: 7 findings, files read: 4 -->
