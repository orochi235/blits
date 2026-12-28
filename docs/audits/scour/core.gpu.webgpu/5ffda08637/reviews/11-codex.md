## A stand-in's retired subject fields can make a fitting frame throw
- where: src/gpu/kernels.ts:107 (Kernels.choose)
- scenario: With the limited device setup in test/gpu-bounds.test.ts, use a 16 KiB binding limit and compile the three-field y shader for 512 subjects. Let the voice finish, replace the subject list with 1,500 subjects, and ask for y. The new rest-only kernel needs 6,000 bytes for subjects. While it compiles, the cached stand-in offers y at rest but still needs 18,000 bytes for its three retired fields. Buffers.sized throws from channel('y'). The candidate should be skipped so the caller can use the CPU until a fitting pipeline is ready.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/bounds.ts
- size: function
- cause: binding preflight checks the requested layout only
- confidence: sure

## The pending-kernel map grows without backpressure during shader churn
- where: src/gpu/kernels.ts:80 (Kernels.choose)
- scenario: A live shader editor cues a replacement shaderPatch at each preview update and asks for the channel while GPU pipeline compilation runs behind the edit rate. Each distinct shader starts another compile and pins its kernel, promise and callback in the pending map until completion, even after its voice has retired. The completed-cache limit does not bound this backlog. Superseded previews should not be able to queue unlimited compiler work and retained state.
- evidence: read
- severity: medium
- size: design
- cause: eager compilation with no pending-work limit
- confidence: sure

## A frame with no eligible channels can expose the previous kernel's rejected ready promise
- where: src/gpu/kernels.ts:126 (Kernels.unselect)
- scenario: With one channel and registered subjects, cue a shader with invalid WGSL, request the channel and observe ready reject. Replace that voice with a plain JS patch writing the same channel. channel() now returns null because the frame needs no kernel, but awaiting ready still rejects with the retired shader's error. The no-kernel frame should clear readiness as empty subject registration already does.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: line
- cause: no-selection path leaves previous readiness in place
- confidence: sure

## A registry close listener can still read and dispatch GPU work on the closing mix
- where: src/gpu/engine.ts:54 (gpu)
- scenario: A watched().on listener handles the mix's synchronous gone notification by checking a retained side's channel while detaching a renderer. The wrapper calls the stock close first, which delivers gone before side.close runs. The listener can receive a live buffer or trigger a new dispatch during close, and the wrapper then destroys that buffer. The close notification should observe a side whose reads already return null, while a close refused inside a read should still leave the side usable.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/watch.ts, src/engine/mix/mixer.ts
- size: function
- cause: GPU teardown follows synchronous close notification
- confidence: sure

## A reused output buffer can lack COPY_DST when a diagnostic kernel writes its flags
- where: src/gpu/submit.ts:46 (submit)
- scenario: In a Node host with a real device, fold an ordered color channel under NODE_ENV=production, then switch NODE_ENV to development and cue a new runner shape on the same mix. The new kernel has overflow flags. With a small subject list, both output sizes fit the same allocation, so Buffers.sized reuses the production buffer without COPY_DST. The flag reset is rejected by WebGPU validation even though submit proceeds to publish the channel. The buffer's usage needs to support every write made by the kernel submission path that reuses it.
- evidence: read
- severity: low
- fix: src/gpu/buffers.ts, src/gpu/kernels.ts
- size: function
- cause: output reuse ignores usage and diagnostics mode
- confidence: sure

## Pipeline failures can produce a diagnostic with no failure reason
- where: src/gpu/compile.ts:67 (compile)
- scenario: The shader module compiles without messages, but createComputePipelineAsync rejects, for example when the device is lost during pipeline creation. The empty compilation message list joins to an empty string, so the fallback to the rejection never runs. A renderer using channel() and the automatic console diagnostic sees a generic message with a blank detail line. The diagnostic should retain the pipeline rejection reason when the module has no compilation errors.
- evidence: read
- severity: low
- size: line
- cause: an empty diagnostics string suppresses the pipeline error
- confidence: sure

## Files read

src/gpu/buffers.ts
src/gpu/compile.ts
src/gpu/engine.ts
src/gpu/kernels.ts
src/gpu/stand-in.ts
src/gpu/submit.ts
src/gpu/webgpu.ts
<!-- done: 6 findings, files read: 7 -->
