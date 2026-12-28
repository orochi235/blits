## The binding limit check can accept a stand-in kernel whose buffers do not fit
- where: src/gpu/bounds.ts:12 (overBinding)
- scenario: Compile a shader that reads eight f32 subject fields for a small subject list, drop it, and grow the list while the replacement one-channel kernel with no subject fields compiles. The preflight measures the replacement's four-byte subject stride. The previous kernel can still be selected as a stand-in, and uploading its 32-byte subject rows can throw where the replacement fits. An older kernel with more outputs can exceed the output binding limit the same way. The fold should skip an oversized candidate and use another fitting candidate or the CPU.
- evidence: read
- severity: medium
- fix: src/gpu/side.ts
- size: function
- cause: binding preflight measures the requested layout instead of the selected layout
- confidence: sure

## CPU and GPU table reads can select different texels at integer boundaries
- where: src/gpu/shader-patch.ts:183 (shaderPatch)
- scenario: Bind a scalar `column` to 0.7 and an eight-column table with different values at indices 6 and 7. Compute the coordinate as `params.column * 10` in both halves of the patch. The bound scalar is f32 on both sides, but JS computes 6.9999998807907104 and the CPU lookup floors it to 6. The generated WGSL call takes the coordinate as f32, so it rounds to 7 and reads column 7. The table helpers should apply the same coordinate conversion before flooring.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: CPU lookup floors an unrounded f64 coordinate
- confidence: sure

## Two voices of one shader share mutable WGSL scratch state
- where: src/gpu/kernel.ts:135 (kernel)
- scenario: Cue one shader twice, for example through two calls to `with`. Its WGSL helper declares `var<private> scratch: f32 = 0.0;` and increments it by one before returning it, corresponding to a JS helper that starts its scratch value at zero for each call. At full weight on a sum channel the CPU gets 1 + 1. The GPU invokes the same runner twice within the same subject invocation, so its private variable survives the first call and the fold gets 1 + 2. Each evaluation should start with the same scratch state.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/authored.ts
- size: design
- cause: module-private lifetime spans every voice using the runner within one invocation
- confidence: sure

## Files read

src/gpu/bounds.ts
src/gpu/columns.ts
src/gpu/kernel.ts
src/gpu/runner.ts
src/gpu/shader-patch.ts

<!-- done: 3 findings, files read: 5 -->
