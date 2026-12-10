## The GPU misses stack overflow warnings for folded color contributions
- where: src/gpu/kernel.ts:135 (kernel)
- scenario: Fill a one-layer overlay stack, then cue a shader patch that contributes a folded color produced by probing a color(add()) mix. The stack fold recognizes its negative tag and attempts to add a layer, but the diagnostic only recognizes positive coverage in v[3]. The GPU drops the layer silently while the CPU warns.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/channels.ts
- size: line
- cause: overflow diagnostic uses a narrower coverage test than the fold
- confidence: sure

## Table bindings erase explicitly declared scalar parameters from the type
- where: src/gpu/shader-patch.ts:15 (WithTables)
- scenario: Instantiate shaderPatch with P = Record<string, number> and T = 'grid', declare params: { gain: 'f32' } and a grid table, then call with({ grid: [1] }) for a one-cell grid. The call typechecks and throws for missing gain. The same conditional also removes gain from the typed at callback even though the constructor declares and binds it.
- evidence: read
- severity: low
- fix:
- size: design
- cause: an explicit scalar index signature is treated as the no-parameter default
- confidence: sure

## An ordered color role can lose its layer when given a folded color
- where: src/gpu/kernel.ts:209 (kernel)
- scenario: In a color(overlay()) channel, put two full-weight shader patches in the same role. One returns a four-number pose from a color(add()) mix, with tag -3, and the other returns a regular opaque OKLab contribution, with coverage 1. CPU stacking converts both to OKLab contributions at coverage 1 before blending. The kernel interpolates the fourth number from -3 to 1, giving -1, then blits_store_layer discards it as nonpositive coverage. The role's layer disappears.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: ordered role interpolation mixes pose tags as coverage
- confidence: sure

## Equal-weight opposite decimal headings can blend to the opposite side on GPU
- where: src/gpu/kernel.ts:209 (kernel)
- scenario: Two equally weighted shader patches in one 360-degree angle role contribute 179.99 and 359.99. The CPU's meanTurn treats the exactly opposite pair as cancellation and averages their normalized headings to about 89.99. With f32 inputs the kernel's difference is about -180.000015, which wraps to just under positive 180 and misses the exact-opposition branch, giving about -90.01 after the fold wraps it.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: exact antipodal comparison after rounding the inputs to f32
- confidence: likely

## A scalar coordinate can select a different table cell in JavaScript and WGSL
- where: src/gpu/shader-patch.ts:189 (shaderPatch)
- scenario: Bind a scalar x computed as 0.6 / 0.2 and a one-row table with different entries at columns 2 and 3. Read params.grid(params.x, 0) in at and table_grid(params.x, 0.0) in WGSL. JavaScript sees x just below 3 and floors it to 2. The packed shader parameter is exactly 3, so the GPU reads column 3. The same bound input can therefore change values when sampling moves from a hosted fold to its compiled shader.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: CPU parameter bindings retain f64 while the GPU rounds at packing
- confidence: sure

## Files read
src/gpu/bounds.ts
src/gpu/columns.ts
src/gpu/kernel.ts
src/gpu/runner.ts
src/gpu/shader-patch.ts
<!-- done: 5 findings, files read: 5 -->
