## A cached stand-in can exceed the buffer limit after a relist
- where: src/gpu/kernels.ts:107 (Kernels.choose)
- scenario: Fold a short subject list on a kernel with one output, using an authored patch that reads 40 fields. Replace the patch with one that writes the same channel and uses one field, and relist with one million subjects on a device with a 128 MiB binding limit. The new kernel passes the binding check, but while it compiles the old kernel is selected as a stand-in. Its subject buffer needs 160 MB, so channel() throws from Buffers.sized instead of skipping the stand-in and leaving the channel on the CPU until compilation. The same gap applies to a stand-in whose extra output axes exceed the limit.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts, src/gpu/bounds.ts
- size: function
- cause: only the requested layout is checked against the current subject count
- confidence: sure

## Shader compilation requests can accumulate without a bound
- where: src/gpu/kernels.ts:80 (Kernels.choose)
- scenario: An interactive shader editor creates a new shaderPatch for each preview and asks for a channel after each edit. When edits arrive faster than pipeline compilation, each distinct shader starts another compile and retains its kernel and promise. Retiring a preview does not release or limit that work, and the eight-entry cache limits apply only after compilation settles.
- evidence: read
- severity: medium
- size: design
- cause: no backpressure on distinct pending compilations
- confidence: sure

## Pipeline failures can be logged without their error
- where: src/gpu/compile.ts:67 (compile)
- scenario: Pipeline creation rejects for a device or pipeline-layout failure while the shader itself compiled with no messages. getCompilationInfo() returns an empty messages array, so the console prints only the generic failure header. If the application uses channel() and never awaits ready, the underlying failure reason is hidden even though compile has it.
- evidence: read
- severity: low
- size: line
- cause: empty shader diagnostics suppress the pipeline rejection text
- confidence: sure

## Relisting from a subject field callback mixes two subject lists in one dispatch
- where: src/gpu/buffers.ts:69 (Buffers.subjects)
- scenario: Register a placeholder list whose field mapper installs the real list with side.subjects() the first time it is called. That public call succeeds and invalidates the old registration. The in-progress upload still writes the placeholder list, and dispatch then uses the new list's length with the old subject data and voice table. channel() can return an output for the new list before any of its fields have been uploaded. The interrupted fold should be discarded or a relist during the fold should be refused.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: the subject upload checks for close after callbacks but does not detect relisting
- confidence: sure

## Overflow flag writes can target an output buffer without COPY_DST
- where: src/gpu/submit.ts:46 (submit)
- scenario: A Node GPU host folds an ordered color channel in development and keeps that mix while switching NODE_ENV to production, as the test suite can do with stubEnv. The cached development pipeline still has overflow flags. Relist with more subjects so the output buffer grows. submit creates the new buffer without COPY_DST based on the current environment, then tries to clear the flags required by the cached kernel. WebGPU raises a validation error. Output usage should cover the operations required by the selected kernel.
- evidence: read
- severity: low
- fix: src/gpu/buffers.ts
- size: function
- cause: pipeline diagnostics and output buffer usage read the environment at different times
- confidence: sure

## Files read

src/gpu/buffers.ts
src/gpu/compile.ts
src/gpu/engine.ts
src/gpu/kernels.ts
src/gpu/stand-in.ts
src/gpu/submit.ts
src/gpu/webgpu.ts

<!-- done: 5 findings, files read: 7 -->
