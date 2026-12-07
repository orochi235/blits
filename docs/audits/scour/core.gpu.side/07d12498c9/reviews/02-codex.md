## Twin checks sample only subject zero for lists of two through four subjects
- where: src/gpu/twins.ts:26 (sample)
- scenario: Register four subjects and use a shader whose JS and WGSL agree on subject zero but disagree on subject three. All four proposed indices round down to zero, so the first-fold check marks the runner checked without seeing the discrepancy. A list smaller than the sample budget should be checked in full.
- evidence: read
- severity: medium
- size: line
- cause: fixed divisor based on sample budget
- confidence: sure

## A live device retains every closed mix through its loss promise
- where: src/gpu/side.ts:106 (GpuSide constructor)
- scenario: Share a long-lived GPU device across mixes created and closed as views mount and unmount. Each pending lost promise reaction captures its side, which still holds its mix, registered subjects and fields callback after close. The device keeps those objects reachable until it is lost. Closing a mix should release them while the device remains usable.
- evidence: read
- severity: medium
- size: function
- cause: device-lifetime reaction captures the side strongly
- confidence: sure

## An oversized read destination is returned as a different array
- where: src/gpu/readback.ts:211 (Readback.take)
- scenario: Reuse a four-element destination after reducing a scalar channel's subject count to three. The read writes into the supplied storage but creates and returns a subarray. The public read contract promises the supplied array as values when it holds the result, including on shrink, so callers expecting its identity and allocation-free reuse lose both.
- evidence: read
- severity: low
- size: line
- cause: oversized destinations are sliced into a new view
- confidence: sure

## Readback can return an older fold after a frame with no GPU output
- where: src/gpu/readback.ts:159 (Readback.turn)
- scenario: Fold and read a channel, then temporarily add a CPU-only writer so the next frame folds nothing. Remove the writer and read again while the transport is held, with the intervening frames sharing the same sequence. The no-output frame leaves last and held pointing to the original fold, which still passes the sequence test. The read should copy the new fold because the preceding frame did not fold the channel.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/readback.ts
- size: design
- cause: no-output frames are absent from readback history
- confidence: sure

## A second fold can leave reads of the same frame pinned to the first
- where: src/gpu/readback.ts:147 (Readback.fold)
- scenario: First read a channel with no previous copy, then change and touch a host signal before the next sync. The signal input counter can trigger a new fold without advancing mix.frame. The next read still takes the old held shot because its frame matches, even though the output now holds the second fold. Subsequent reads should see the last fold when they fall back to the current frame.
- evidence: read
- severity: medium
- size: function
- cause: held copies distinguish frames but not folds
- confidence: sure

## A skipped copy can make an unrelated channel return stale values
- where: src/gpu/readback.ts:171 (Readback.turn)
- scenario: Read A in frame 1. In frame 2 a CPU-only writer keeps A off the GPU, but B still folds and is requested. At frame 3, remove the writer and call read(A) as the first GPU access. This marks A wanted, keeping the frame 1 shot held. When all slots are busy and turn skips the copy of frame 2's B, the skip flag makes read(A) accept the frame 1 shot even though A was absent from the skipped fold. A should fall back to the frame 3 fold.
- evidence: read
- severity: low
- size: function
- cause: skip eligibility is shared across channels
- confidence: sure

## Invalid read names accumulate while nothing folds
- where: src/gpu/side.ts:190 (GpuSide.read)
- scenario: Start a GPU mix before registering subjects and issue reads under distinct names, such as keys supplied by a host's dynamic channel picker. Every call returns null but adds its string to wanted. With no fold, turn returns before clearing the set, and subjects also forgets the fold without clearing it. Rejected names should not accumulate while the mix has no GPU outputs.
- evidence: read
- severity: low
- fix: src/gpu/side.ts, src/gpu/readback.ts
- size: function
- cause: failed reads are queued before output validation
- confidence: sure

## Twin checks miss finite results that disagree with NaN or infinity
- where: src/gpu/twins.ts:53 (compare)
- scenario: A shader divides by zero and reads back a non-finite value on the GPU while the JS fallback guards that input, or the reverse. A NaN difference fails the greater-than test. With a CPU infinity the tolerance is itself infinite, which also suppresses a finite-versus-infinite mismatch. The check should report a non-finite mismatch.
- evidence: read
- severity: medium
- size: line
- cause: tolerance arithmetic on non-finite values
- confidence: sure

## A refused twin map permanently consumes the runner's check
- where: src/gpu/twins.ts:87 (Twins.after)
- scenario: The staging map for a runner's first fold rejects while the GPU side survives, for instance after a staging allocation failure. The callback drops the sample and later folds never retry because the runner was marked checked at submission. The next successful fold and readback should be able to check the runner.
- evidence: read
- severity: low
- size: function
- cause: runners are marked checked before comparison completes
- confidence: sure

## Closing during compilation can repopulate the cleared kernel cache
- where: src/gpu/side.ts:120 (GpuSide.close)
- scenario: Trigger async compilation, close the mix before it finishes, and retain the side reference. Kernels.clear empties compiledOnes, but the pending completion appends its pipeline into the list afterward. A closed side should release that pipeline instead of retaining it.
- evidence: read
- severity: medium
- fix: src/gpu/kernels.ts
- size: function
- cause: in-flight completion is not invalidated on close
- confidence: sure

## Ready can wait on a kernel for an obsolete subject count
- where: src/gpu/side.ts:136 (GpuSide.ready)
- scenario: Compile a fold for 100 subjects, register 200 and start compilation, then register 100 again and fold immediately using the cached pipeline. Ready still returns the pending promise for 200 and can reject even though the current fold already has its working kernel. It should reflect the kernel selected for the current request.
- evidence: read
- severity: medium
- fix: src/gpu/kernels.ts
- size: function
- cause: ready updates only on a cache miss
- confidence: sure

## A fold can mark voices as seen and cache the frame before submission fails
- where: src/gpu/side.ts:232 (GpuSide.refresh)
- scenario: A registered fields callback throws once while a newly cued GPU voice's first fold uploads subjects. Refresh has already cached the frame and dispatch has already marked the voice as folded. After the caller catches the error and retries on that frame, refresh can return the empty outputs without retrying, while the mix can already treat subjects as met by that voice. Both states should depend on a successful submission.
- evidence: read
- severity: medium
- size: function
- cause: frame and voice state commit before submission
- confidence: sure

## A retired shader's subject fields can force every later channel onto the CPU
- where: src/gpu/side.ts:260 (GpuSide.dispatch)
- scenario: Run a shader with many subject fields against a small list, stop it, and then register a larger list and fold only an ordinary scalar animation. The output and the active runners' subject data fit, but the binding check counts every field the retired runner ever used and refuses the entire fold. A fresh mix with only the active animation can still fold the same subjects on the same device.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/kernels.ts
- size: design
- cause: binding limits are tested against historical runners
- confidence: sure

## Multiple new runners can silence all but one twin mismatch
- where: src/gpu/twins.ts:41 (compare)
- scenario: Cue two new shader patches on separate channels before the first fold and give each a distinct mismatch between WGSL and JS. Both warnings use the first runner as their warnOnce key, so only the first mismatched output is reported. Both runners are then marked checked, so later folds never report the other mismatch.
- evidence: read
- severity: low
- size: design
- cause: one warning key covers every output in the batch
- confidence: sure

## Files read

src/gpu/engine.ts
src/gpu/readback.ts
src/gpu/side.ts
src/gpu/twins.ts
src/gpu/webgpu.ts

<!-- done: 14 findings, files read: 5 -->
