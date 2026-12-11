## Parenthesized shader bindings lose their generated field names
- where: src/gpu/shader-patch.ts:173 (shaderPatch)
- scenario: Change a valid shader's `out.y = subject.x;` to `out.y = (subject).x;`, with `fields: { x: 'f32' }` and an equivalent JS `at`. Parenthesizing the struct expression is valid WGSL. The binding rewrite only matches an immediate dot after `subject`, so the lowered access still reads `x` from a generated Subject with only `s_x`. The GPU kernel fails to compile instead of accepting the same field read.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/source.ts
- size: function
- cause: binding rewrite requires a bare identifier before the dot
- confidence: sure

## Two valid shaders with different diagnostic severities fail when cued together
- where: src/gpu/kernel.ts:112 (kernel)
- scenario: Cue two shader patches that compile alone, one with `diagnostic(off, derivative_uniformity);` in its helpers and another with `diagnostic(warning, derivative_uniformity);`. The combined module contains both directives because the set compares their full text. WGSL rejects conflicting module diagnostic controls for the same rule, so the two patches lose GPU execution when played together.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/shader-scope.ts
- size: design
- cause: per-shader diagnostics hoisted into one module scope
- confidence: sure

## The parameter schema can omit a scalar that the callback requires
- where: src/gpu/shader-patch.ts:40 (ShaderSpec)
- scenario: Construct `shaderPatch<Cell, Pose, { gain: number }>` with a shader reading `params.gain` and an `at` returning `{ y: args.gain }`, and forget the `params: { gain: 'f32' }` declaration. The call and `.with({ gain: 2 })` both typecheck. The constructor silently drops the supplied number, and the first CPU probe throws from the proxy. The scalar declaration should be required when the type names a required parameter.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: required callback parameter keys have an optional schema
- confidence: sure

## Editing a scalar in the CPU shader callback changes later samples of the patch
- where: src/gpu/shader-patch.ts:191 (shaderPatch)
- scenario: Bind `gain: 2` with `with`. Implement a capped gain with `args.gain = Math.min(args.gain, subject.limit)` in `at`, and `out.y = min(params.gain, subject.limit);` in WGSL. The public callback type permits the assignment. Probe subjects whose limits are 1 then 3. The first CPU probe stores 1 in the arguments shared across all invocations, so the second returns 1. The GPU still reads 2 from the bound values and returns 2 for the second subject. The binding should stay fixed across samples or the argument type should refuse writes.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: mutable callback arguments share persistent storage across samples
- confidence: sure

## Files read

src/gpu/bounds.ts
src/gpu/columns.ts
src/gpu/kernel.ts
src/gpu/runner.ts
src/gpu/shader-patch.ts
<!-- done: 4 findings, files read: 5 -->
