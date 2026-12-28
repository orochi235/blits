## A cached stand-in can exceed the device's buffer limits after the subject list grows
- where: src/gpu/kernels.ts:106 (Kernels.choose)
- scenario: Compile a kernel that outputs x and y for a small subject list. Cue a CPU-only patch writing y and register a larger list for which x alone fits the storage limit but x and y together do not. While the x-only kernel compiles, the old kernel can stand in for x. The bounds check used the requested kernel, but submission allocates the old kernel's full output, so channel("x") throws a RangeError instead of trying a fitting candidate or returning null. The same mismatch applies when the old kernel reads more subject fields.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: stand-in selection skips the buffer size check for the kernel it will dispatch
- confidence: sure

## Shader changes can queue an unbounded number of obsolete compilations
- where: src/gpu/kernels.ts:80 (Kernels.choose)
- scenario: A live shader editor replaces its current shader patch and asks for the channel after each edit. On a device that compiles more slowly than edits arrive, every distinct patch starts a pipeline and retains an entry until its compile settles, even after its voice leaves. The eight-entry caps apply only after compilation finishes, so obsolete work can build up ahead of the current shader. In-flight compilation should be bounded and obsolete requests should be coalesced.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: distinct requests start compiling immediately without a concurrency limit
- confidence: sure

## Output buffer reuse can prevent overflow flags from being reset
- where: src/gpu/submit.ts:43 (submit)
- scenario: In a Node WebGPU host, start under NODE_ENV=production so the output buffer is allocated without COPY_DST. Switch to development and cue a different shader for an ordered color channel so its new kernel includes overflow flags. When the existing output capacity fits, Buffers.sized reuses the production buffer and the flag reset writeBuffer fails WebGPU validation because COPY_DST is missing. The development fold should allocate an output buffer that supports resetting the flags.
- evidence: read
- severity: low
- fix: src/gpu/buffers.ts
- size: function
- cause: output buffer reuse checks capacity without checking usage
- confidence: sure

## An empty shader diagnostic list hides the pipeline error from the log
- where: src/gpu/compile.ts:67 (compile)
- scenario: Pipeline creation rejects for a device or pipeline error after the shader module compiled cleanly. The module reports an empty compilation message list. Joining that list yields an empty string, so the log says the kernel did not compile without including the pipeline error. A renderer that only asks for channel() and falls back to the CPU loses the cause unless it separately awaits ready.
- evidence: read
- severity: low
- fix:
- size: line
- cause: diagnostic fallback handles missing messages but not empty messages
- confidence: sure

## Files read

src/gpu/buffers.ts
src/gpu/compile.ts
src/gpu/engine.ts
src/gpu/kernels.ts
src/gpu/stand-in.ts
src/gpu/submit.ts
src/gpu/webgpu.ts

<!-- done: 4 findings, files read: 7 -->
