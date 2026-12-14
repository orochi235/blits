## Conflicting shader diagnostic settings invalidate the shared kernel
- where: src/gpu/kernel.ts:112 (kernel)
- scenario: Cue two independently valid shader patches whose helpers start with `diagnostic(off, derivative_uniformity);` and `diagnostic(warning, derivative_uniformity);`, respectively. Each can compile on its own. Together both directives survive exact-string deduplication and the generated WGSL has conflicting module controls for one rule, so the shared pipeline fails to compile.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/shader-scope.ts
- size: design
- cause: per-shader diagnostic controls merged at module scope
- confidence: sure

## Shader parameter and table types promise bindings the declaration may omit
- where: src/gpu/shader-patch.ts:40 (ShaderSpec)
- scenario: Construct `shaderPatch<Subject, Pose, { gain: number }>` with `at: (_p, _s, _setting, params) => ({ y: params.gain })` and omit `spec.params`. The constructor and `.with({ gain: 2 })` both succeed, but the first CPU sample throws because the proxy has no gain binding. Explicit table type arguments have the same hole when `spec.tables` is omitted, even though `at` receives the declared table lookup as a required function in its type.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: optional schemas for required bindings
- confidence: sure

## Files read

src/gpu/bounds.ts
src/gpu/columns.ts
src/gpu/kernel.ts
src/gpu/runner.ts
src/gpu/shader-patch.ts

<!-- done: 2 findings, files read: 5 -->
