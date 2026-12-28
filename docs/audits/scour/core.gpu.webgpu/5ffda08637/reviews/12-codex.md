## A cached stand-in can exceed the buffer limit and abort the fold
- where: src/gpu/kernels.ts:107 (Kernels.choose)
- scenario: Compile a kernel for a small subject list with several GPU channels or shader fields. Register a larger list and cue a new voice that leaves some of those channels on the CPU, so the smaller requested kernel fits. While it compiles, a cached stand-in can still be selected by its channel intersection even though it allocates buffers for all of its original channels and fields. The fold throws from Buffers.sized, and read() returns null. It should skip the oversized candidate and try another stand-in or stay on the CPU until compilation finishes.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/bounds.ts
- size: function
- cause: size checks cover the requested kernel only
- confidence: sure

## Distinct kernel requests can queue unbounded compilation work
- where: src/gpu/kernels.ts:80 (Kernels.choose)
- scenario: A shader editor previews each accepted source edit by creating a shaderPatch and requesting a channel. Each new shader has a distinct runner key. When edits arrive faster than compilation completes, every intermediate version launches a pipeline build and stays in pending even after the editor has moved on. Only settled entries are capped. Limit in-flight builds and coalesce queued requests so obsolete previews cannot exhaust memory or delay the current preview behind an arbitrarily long backlog.
- evidence: read
- severity: medium
- size: design
- cause: no backpressure on in-flight compilation
- confidence: sure

## A cached diagnostic kernel can reset flags in a buffer without COPY_DST usage
- where: src/gpu/submit.ts:48 (submit)
- scenario: In a Node host or test that switches NODE_ENV, compile an ordered-color kernel in development and allocate its first output buffer in production, or first allocate in production, change to development, and compile a diagnostic kernel that fits the existing output allocation. Clearing the diagnostic flags calls writeBuffer on an output buffer that lacks COPY_DST, which produces a WebGPU validation error. The allocation and reuse rules should guarantee the usage required by the selected kernel.
- evidence: read
- severity: low
- fix: src/gpu/buffers.ts, src/gpu/kernels.ts
- size: function
- cause: buffer usage and kernel diagnostics are selected independently
- confidence: sure

## Files read

src/gpu/buffers.ts
src/gpu/compile.ts
src/gpu/engine.ts
src/gpu/kernels.ts
src/gpu/stand-in.ts
src/gpu/submit.ts
src/gpu/webgpu.ts

<!-- done: 3 findings, files read: 7 -->
