## Two shaders with different settings for the same diagnostic break the combined kernel
- where: src/gpu/kernel.ts:112 (kernel)
- scenario: Cue two otherwise valid shader patches together, one whose helpers start with `diagnostic(off, derivative_uniformity);` and another whose helpers start with `diagnostic(warning, derivative_uniformity);`. Either shader can compile on its own. Together the generated WGSL contains conflicting module-scope controls for the same rule, so pipeline compilation rejects the shared kernel and other eligible voices lose that GPU fold too.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/shader-scope.ts, src/gpu/kernels.ts
- size: design
- cause: module diagnostics are merged by full text instead of by rule and shader scope
- confidence: sure

## A shader callback can change the CPU's bound values without changing the GPU's
- where: src/gpu/shader-patch.ts:191 (shaderPatch)
- scenario: Bind `gain: 2` and use `at` to scale the gain by the subject's multiplier with `p.gain *= cell.multiplier` before returning it. The callback type permits the assignment. Probing subjects with multipliers 2 and 3 returns 4 and 12 on the CPU because the same argument object is reused. The equivalent WGSL `params.gain * subject.multiplier` returns 4 and 6 because the packed gain stays at 2.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: writable callback arguments share CPU state across reads
- confidence: sure

## Shader binding types promise parameters and tables whose declarations can be omitted
- where: src/gpu/shader-patch.ts:40 (ShaderSpec)
- scenario: Specify `{ gain: number }` as the scalar bindings and `'grid'` as the table name, then omit `params` and `tables` from the spec. Both `with({ gain: 2, grid: [3] })` and an `at` expression such as `p.gain * p.grid(0, 0)` typecheck. `with` silently discards both supplied bindings and a CPU probe throws on the first lookup. The constructor type should require the declarations that those signatures promise. The missing-scalar case already appears as a type-correct runtime failure in the GPU patch tests.
- evidence: read
- severity: low
- fix: test/gpu-patch.test.ts
- size: design
- cause: optional declarations are independent of required binding types
- confidence: sure

## The CPU callback cannot read the shader's documented lag input
- where: src/gpu/shader-patch.ts:49 (ShaderSpec.at)
- scenario: Reuse a shader patch that writes `lag` in two cues over the same subject. Give the cues stagger delays of 25 and 50 ms and matching initial seeks of 25 and 50 ms. Sample both while they are playing, after their delays. The subject-relative elapsed time, phase, pass and mix timestamp agree, but the GPU writes each cue's own delay. The CPU callback receives the same subject, bound parameters and clock values, so it has no patch input that can distinguish the cues' lags. A direct probe or CPU fallback cannot reproduce both results from the documented inputs.
- evidence: read
- severity: medium
- fix: src/types/patch.ts, src/engine/fold/contribution.ts, src/gpu/hosted.ts
- size: design
- cause: the GPU exposes a per-cue clock difference that the CPU callback is never given
- confidence: sure

## Files read

src/gpu/bounds.ts
src/gpu/columns.ts
src/gpu/kernel.ts
src/gpu/runner.ts
src/gpu/shader-patch.ts

<!-- done: 4 findings, files read: 5 -->
