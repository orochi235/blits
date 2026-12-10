## The shader callback can promise scalars and table functions that the patch never binds
- where: src/gpu/shader-patch.ts:39 (ShaderSpec)
- scenario: Define a shader with P = { gain: number } or T = 'grid', and let its at callback read gain or call grid. Omitting the corresponding params or tables declaration typechecks, as does passing the expected bindings to with(). The patch silently ignores those bindings and its CPU callback throws when it reads the missing name. The declared callback inputs should require the matching schemas.
- evidence: read
- severity: medium
- size: design
- cause: optional schemas for required bindings
- confidence: sure

## String-indexed scalar parameters disappear from the binding type when a table is declared
- where: src/gpu/shader-patch.ts:12 (WithTables)
- scenario: Declare P = Record<string, number> for a shader generated from a parameter map, pass params: { gain: 'f32' }, and declare a 'grid' table. Calling with({ grid: [1] }) typechecks because WithTables drops P. It throws for missing gain. Supplying gain as an extra property on an object literal instead fails excess-property checking. The binding type should express the scalar and table inputs the implementation accepts.
- evidence: read
- severity: low
- size: design
- cause: index-signature erasure
- confidence: sure

## The GPU omits overflow warnings when an ordered stack drops a folded color
- where: src/gpu/kernel.ts:135 (kernel)
- scenario: In development, fill an overlay({ layers: 1 }) channel with one opaque voice, then contribute an already-folded color from color(add()) at positive weight. The ordered fold recognizes the negative color tag as a visible layer and drops it because the stack is full. The overflow flag checks only v[3] > 0, so the GPU stays silent where the CPU emits the stack overflow diagnostic.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: overflow test ignores folded color tags
- confidence: sure

## Equal scalar and table bindings can compare unequal only on the CPU
- where: src/gpu/shader-patch.ts:211 (shaderPatch)
- scenario: Bind gain: 0.1 and grid: [0.1] for a one-cell table. Have both halves output 1 when the grid sample is greater than gain and 0 otherwise. The JS table sample is already rounded to f32 and is greater than the JS scalar 0.1. On the GPU both inputs have the same f32 representation, so the shader returns 0. Use the same binding representation for the two CPU inputs that the GPU receives.
- evidence: read
- severity: medium
- size: line
- cause: scalar and table bindings round at different boundaries
- confidence: sure

## A long-lived mix retains stock runners for every channel combination it has packed
- where: src/gpu/runner.ts:53 (cachedRunner)
- scenario: In a GPU mix with many numeric channels, cue short keys patches generated from user-selected channel subsets. Drop each patch after playback and keep the mix open. Each distinct subset creates a runner retained by the mix's channel lookup, including its generated WGSL. The bounded pipeline cache can evict the obsolete kernels and the patch cache can collect the patches, but the runner map keeps every subset ever used.
- evidence: read
- severity: low
- size: function
- cause: unbounded strong cache per mix
- confidence: sure

## Shader extension directives are emitted after declarations
- where: src/gpu/kernel.ts:126 (kernel)
- scenario: Supply a WebGPU device with shader-f16 enabled and a shaderPatch whose helpers start with enable f16; followed by a function using f16 locals. The generated module places the directive after the storage declarations and built-in functions. WGSL requires enable directives before declarations, so the pipeline fails to compile despite the device supporting the feature.
- evidence: read
- severity: low
- size: design
- cause: module directives appended with helper declarations
- confidence: sure

## Valid Unicode field and parameter names are rejected before shader generation
- where: src/gpu/shader-patch.ts:112 (check)
- scenario: Define a shader for a subject with a numeric posición field, declare fields: { posición: 'f32' }, and read subject.posición in the body. TypeScript and WGSL accept the identifier and the WGSL member rewriter recognizes its characters, but shaderPatch throws. The same ASCII restriction rejects such GPU channel names and table calls need the same identifier handling.
- evidence: read
- severity: low
- fix: src/gpu/kernel.ts, src/gpu/wgsl/shader-bindings.ts
- size: function
- cause: ASCII-only identifier validation
- confidence: sure

## Binding rewrites accesses to local structs that shadow the shader's inputs
- where: src/gpu/shader-patch.ts:172 (shaderPatch)
- scenario: Define a helper struct Point with a member x. In a nested shader block declare let subject = Point(1.0); and assign out.x = subject.x;. The binding pass turns the local member access into subject.s_x, which does not exist. WGSL permits the local shadowing and should read the Point member.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/source.ts, src/gpu/wgsl/shader-bindings.ts
- size: design
- cause: binding rewrite ignores lexical scope
- confidence: sure

## Files read

src/gpu/bounds.ts
src/gpu/columns.ts
src/gpu/kernel.ts
src/gpu/runner.ts
src/gpu/shader-patch.ts

<!-- done: 8 findings, files read: 5 -->
