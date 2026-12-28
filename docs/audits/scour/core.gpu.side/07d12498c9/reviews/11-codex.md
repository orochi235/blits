## Development stack diagnostics queue a new staging buffer on every fold while the GPU is behind
- where: src/gpu/stack-warnings.ts:20 (StackWarnings.after)
- scenario: Run a development GPU mix with a non-overflowing ordered color stack and keep folding in a host-driven sync loop while the device is still processing earlier frames. Every fold allocates and submits another mapped staging buffer, even with previous checks for the same rules pending. Outstanding diagnostic buffers and copy submissions grow with the backlog. The diagnostic should bound its outstanding work.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no backpressure on diagnostic staging
- confidence: sure

## A failed kernel remains the ready result after the GPU no longer needs it
- where: src/gpu/side.ts:322 (GpuSide.dispatch)
- scenario: Cue a shader whose WGSL fails compilation, fold, and observe the rejection of ready. Remove that voice and leave a CPU-only voice on the sole channel, then call channel again. Eligibility now has no GPU channels and dispatch returns before updating the selected kernel. Reading ready still rejects for the removed shader, although the current voices require no kernel. Empty subject registration already resolves ready in the equivalent no-kernel state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: early fallback leaves the previous kernel selected
- confidence: sure

## Readback can return a fold from discarded history several frames after a rewind
- where: src/gpu/readback.ts:166 (Readback.turn)
- scenario: On a taped mix, fold and read an animated channel at a late frame, seek back several frames, make a control edit that branches the tape, and sync several times before the next GPU call, staying earlier than the discarded fold's sequence. Read the channel. Its last fold on the old branch passes the one-sided sequence check, so readback can return that discarded frame even though it is several syncs away and no copy was skipped. The first read should use the new branch's fold when no recent copy on that branch is available.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: rewind leaves readback eligible for the discarded branch
- confidence: sure

## A failed fold can overwrite the last fold's CPU reasons
- where: src/gpu/side.ts:321 (GpuSide.dispatch)
- scenario: Fold a mix with one CPU-only voice and a GPU channel, then remove the CPU-only voice and touch a shader subject whose fields callback throws on its next call, as in the readback tests' fields failure path. Refresh replaces the previous reasons with an empty list before field upload throws. The reasons getter now claims no fallback for the last fold even though the attempt never submitted a replacement.
- evidence: read
- severity: low
- fix: src/gpu/reasons.ts
- size: function
- cause: reasons published before the fold outcome
- confidence: sure

## Different channel sets can suppress each other's CPU fallback warning
- where: src/gpu/reasons.ts:37 (Reasons.note)
- scenario: Use a kit with a CPU-only label channel and numeric channels named x, y, and "x,y". Play one patch declaring writes to label and "x,y", then another declaring writes to label, x, and y, with label first in both. Both refusals cite the same unsupported label rule. Joining channel names with commas gives both different channel lists the same warning key, suppressing the warning for the second list.
- evidence: read
- severity: low
- fix:
- size: line
- cause: ambiguous serialization of channel names
- confidence: sure

## An oversized stand-in can throw even though the requested kernel fits
- where: src/gpu/side.ts:346 (GpuSide.dispatch)
- scenario: Compile a kernel folding two wide vector channels for a small crowd. Cue a CPU-only voice on one channel and grow the registered crowd to a size where the remaining channel fits the device's output limit by itself, but both channels no longer fit together. While the narrower kernel compiles, dispatch accepts the old kernel as a stand-in and submit sizes its output for both channels. The buffer allocation throws from channel(), instead of skipping this stand-in and reporting that the narrower kernel is pending. A stand-in can likewise retain more subject fields than the new kernel.
- evidence: read
- severity: medium
- fix: src/gpu/bounds.ts
- size: function
- cause: binding checks use the requested layout instead of the candidate layout
- confidence: sure

## Closing the GPU side from a weight callback still starts kernel compilation
- where: src/gpu/side.ts:317 (GpuSide.dispatch)
- scenario: Cue an otherwise GPU-eligible shader with a per-subject weight signal that calls side.close() and returns 1. Call channel() for the first time. Close clears the kernel selection, but dispatch resumes after the signal and calls kernels.choose(), which starts compilation and replaces ready with that new request. The side's existing callback-close behavior should stop GPU work and keep teardown in effect.
- evidence: read
- severity: medium
- fix: src/gpu/reads.ts
- size: function
- cause: dispatch continues after a callback tears down the side
- confidence: sure

## Files read

src/gpu/readback.ts  
src/gpu/reasons.ts  
src/gpu/side.ts  
src/gpu/stack-warnings.ts

<!-- done: 7 findings, files read: 4 -->
