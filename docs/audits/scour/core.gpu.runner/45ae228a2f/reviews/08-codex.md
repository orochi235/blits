## Shader variants made with with() share mutable WGSL helper state
- where: src/gpu/shader-patch.ts:243 (shaderPatch)
- scenario: Take the counting shader pattern in test/gpu-kernel.test.ts, with a private counter that increments on each run and a JS at() that returns 1. Make two patches using with({}) on one shader and cue both at full weight on a sum channel. Both descriptors carry the same runner key, so runnersOf emits one runner and the two calls for each subject share its private counter. They return 1 and 2 and sum to 3, while the CPU sums to 2 and the kernel's per-patch state isolation calls for two counters.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts, src/gpu/kernels.ts
- size: function
- cause: stateful helper identity follows the shared shader
- confidence: sure

## Shader callbacks can read a promised binding whose declaration is missing
- where: src/gpu/shader-patch.ts:41 (ShaderSpec)
- scenario: Declare shaderPatch<Cell, Pose, { gain: number }> and use p.gain in the CPU at() with params omitted, or declare the table generic as 'grid' and call p.grid(0, 0) with tables omitted. Both specs typecheck, and the initial patch can be cued directly as documented. At the first CPU sample, the Proxy throws because make only installs declared bindings. The types should require the corresponding declarations when those bindings are promised.
- evidence: read
- severity: low
- size: design
- cause: optional declarations for required bindings
- confidence: sure

## Adding a table can remove required scalar bindings from the public types
- where: src/gpu/shader-patch.ts:16 (WithTables)
- scenario: Use a shared scalar type Record<string, number> & { gain: number } and declare one grid table. WithTables drops the entire scalar type because it has a string index signature. The CPU callback cannot read the declared gain through its parameter type, and with({ grid: [1] }) typechecks but throws for the missing gain. The table type needs to preserve the named scalar.
- evidence: read
- severity: low
- size: design
- cause: discarding named keys along with the index signature
- confidence: sure

## Files read

src/gpu/bounds.ts
src/gpu/columns.ts
src/gpu/kernel.ts
src/gpu/runner.ts
src/gpu/shader-patch.ts

<!-- done: 3 findings, files read: 5 -->
