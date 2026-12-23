## A local named f32 makes a table call fail to compile
- where: src/gpu/wgsl/authored.ts:240 (boundBody)
- scenario: A shader with table grid uses `let f32 = 1.0; out.y = table_grid(f32, 0);`. The inserted conversion becomes `f32(f32)`, resolving the callee to the local scalar instead of the predeclared conversion. Both input coordinates are supported and the shader should read column 1, row 0.
- evidence: read
- severity: medium
- size: function
- cause: generated conversion uses a name in authored lexical scope
- confidence: sure

## Distinct shader patches can collide on a pipeline override ID
- where: src/gpu/wgsl/authored.ts:271 (scopedHelpers)
- scenario: Fold two shader patches together with helpers `@id(0) override gain: f32 = 1.0;` and `@id(0) override gain: f32 = 2.0;`, each reading its gain in the body. Each patch compiles alone using its default, but the combined module contains two overrides with ID 0 even though their names have different prefixes. WGSL requires unique IDs across the module, so the patches cannot fold together.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts
- size: design
- cause: module-wide numeric IDs survive helper scoping
- confidence: sure

## Rounded Bézier polynomial evaluations can send bisection outside the permitted time interval
- where: src/gpu/wgsl/easing.ts:47 (blits_bezier)
- scenario: Use a tween with Bézier controls `[1, 0, 0, 1]` at exactly representable progress `0.4999999403953552`. Its exact cubic x is `0.5 + 4 * (t - 0.5)^3` and the CPU parameter is about 0.49753922. Separately rounded f32 Horner operations, which WGSL permits, send the solver to about 0.49670258. Even the CPU sample one f32 step earlier has parameter about 0.49718311, leaving an eased-value error of about 0.00072 against that nearest permitted sample. This differs from the ruled case because the input progress is exact and rounding inside the solver excludes the correct root.
- evidence: read
- severity: low
- size: function
- cause: cancellation in the x polynomial reverses the bisection comparison
- confidence: sure

## Files read

src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/source.ts

<!-- done: 3 findings, files read: 5 -->
