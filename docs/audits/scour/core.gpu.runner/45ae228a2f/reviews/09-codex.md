## Reusing one shader lets overlapping voices share its private scratch state
- where: src/gpu/kernel.ts:136 (kernel)
- scenario: Use the private counter pattern in test/gpu-kernel.test.ts, with WGSL calling count() once and the JS at returning 1. Cue the same ShaderPatch twice at unit weight on a sum channel, or cue two patches made by its with(). Each CPU evaluation contributes 1. Both GPU rows call the same run function in one subject invocation and share its private n, so they contribute 1 and 2. Distinct shaderPatch declarations are isolated, yet reusing one declaration changes the result.
- evidence: read
- severity: medium
- size: design
- cause: private storage scoped to the runner rather than each evaluation
- confidence: sure

## A shader can require a scalar in with() without declaring a slot for it
- where: src/gpu/shader-patch.ts:41 (ShaderSpec)
- scenario: Define shaderPatch<Cell, Pose, { gain: number }> with an at callback that reads p.gain and omit the optional params field. Bind it with with({ gain: 2 }). Both calls typecheck, but with() discards gain, and the first CPU sample throws that gain was not declared. A spec with required scalar keys should require the corresponding declarations.
- evidence: read
- severity: medium
- size: design
- cause: optional declaration map for required scalar keys
- confidence: sure

## A short loop loses its pass index after a long seek
- where: src/gpu/columns.ts:60 (passBits)
- scenario: Use the 0.1 ms looping shader duration exercised by test/gpu/stagger.gpu.ts and use the pass index to alternate a binary output, with s.pass % 2 on the CPU and pass_index % 2 on the GPU. Seek a little over 59 hours into the loop to the middle of pass 2,147,483,648. The CPU returns 0, but the GPU encodes 2,147,483,647 and returns 1, then sticks at 1 on later even passes. The fold should preserve the pass or keep the affected shader on the CPU.
- evidence: read
- severity: low
- fix: src/gpu/table.ts, src/gpu/row-clock.ts, src/gpu/wgsl/timing.ts, src/gpu/eligible.ts
- size: design
- cause: pass indices silently saturate at the signed 32-bit limit
- confidence: sure

## A table driven by phase can select the next cell early on the GPU
- where: src/gpu/shader-patch.ts:183 (shaderPatch)
- scenario: Bind a two-column table with contents [0, 1] and sample it as grid(phase * 2, 0) in both halves of a 1000 ms shader patch. At elapsed 499.99999 ms the CPU floors 0.99999998 to column 0. The unstaggered GPU row rounds phase to 0.5, so its lookup floors 1 to column 1 and returns the other value. The two paths should agree at the cell boundary.
- evidence: read
- severity: low
- fix: src/gpu/kernel.ts, src/gpu/table.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: table coordinates use different precision before flooring
- confidence: sure

## Files read

src/gpu/bounds.ts
src/gpu/columns.ts
src/gpu/kernel.ts
src/gpu/runner.ts
src/gpu/shader-patch.ts

<!-- done: 4 findings, files read: 5 -->
