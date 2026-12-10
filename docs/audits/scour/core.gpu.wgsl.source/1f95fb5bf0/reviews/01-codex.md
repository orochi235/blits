## Bounded glides can lose a crossing selected by the CPU
- where: src/gpu/wgsl/closed.ts:99 (blits_closed_bound)
- scenario: A numeric glide starts at 1000000.03125, heads toward an upper bound of 1000000.09375 with velocity 0.1, ms 1000, and stiffness 0.01. The CPU selects CROSS and reaches the bound after roughly 0.98 seconds, then springs from it. The packed origin and goal round to 1000000 and 1000000.125, so the shader calculates a negative left and coasts forever. After about 11 seconds the CPU position rounds to 1000000.25 and the GPU position rounds to 1000000.125.
- evidence: read
- severity: low
- fix: src/gpu/run-row.ts, src/gpu/runners/motion.ts
- size: design
- cause: crossing time recomputed from rounded absolute endpoints
- confidence: sure

## A linear easing can jump a frame early at a repeated stop
- where: src/gpu/wgsl/easing.ts:51 (blits_ease_points)
- scenario: Tween from 0 to 100 over 1000 ms with linear points [0, [0, 0.6], [1, 0.6], 1]. Sample at 599.99999 ms, which a fractional timestamp or stagger can produce. The CPU is before the jump and produces 0. The GPU rounds the timestamp to 600 and both the progress and the stored stops to the same f32, so the exact-hit path chooses the last point and produces 100.
- evidence: read
- severity: low
- fix: src/gpu/runners/motion.ts, src/gpu/timings.ts
- size: design
- cause: discontinuity side lost when progress is rounded
- confidence: sure

## Step easing can stay on the old plateau at an exact boundary
- where: src/gpu/wgsl/easing.ts:71 (blits_ease)
- scenario: Tween from 0 to 410 with ms 410 and ease { steps: 41 }. At exactly 10 ms, the CPU floors (10 / 410) * 41 to 1 and produces 10. Both times are exactly representable in f32, but the rounded progress times 41 rounds to 0.9999999403953552, so the shader floors to 0 and produces 0.
- evidence: read
- severity: low
- fix: src/gpu/runners/motion.ts, src/gpu/timings.ts
- size: design
- cause: flooring rounded progress at step boundaries
- confidence: sure

## Reading a parameter named var can trigger the reserved-local error
- where: src/gpu/wgsl/shader-bindings.ts:96 (shaderBindings)
- scenario: Declare a scalar parameter named var and write `if (params.var < 2.0 && 3.0 > subject.x) { out.y = 1.0; } else { out.y = 0.0; }`. Parameter names can be WGSL keywords because the binder rewrites them. The local check treats `var < 2.0 && 3.0 > subject` as a variable declaration and throws that subject is reserved, before rewriting the valid parameter read.
- evidence: read
- severity: medium
- size: function
- cause: declaration pattern scans member names and comparisons
- confidence: sure

## Helpers reject explicitly addressed local params variables
- where: src/gpu/wgsl/shader-bindings.ts:78 (checkHelpers)
- scenario: Declare a per-voice gain and supply `struct Settings { gain: f32 } fn apply(gain: f32) -> f32 { var<function> params = Settings(gain); return params.gain; }`. Call `apply(params.gain)` from the body. The helper reads an ordinary local initialized from its argument. The checker sees the address-space closing angle immediately before the name and never records the local, so constructing the patch throws that params.gain is readable only in the body.
- evidence: read
- severity: medium
- size: function
- cause: local declarations recognized only by their preceding token
- confidence: sure

## Helpers reject private module variables named params
- where: src/gpu/wgsl/shader-bindings.ts:72 (checkHelpers)
- scenario: A patch has a per-voice gain and declares `struct Settings { gain: f32 } var<private> params: Settings; fn apply(gain: f32) -> f32 { params = Settings(gain); return params.gain; }`. Its body calls `apply(params.gain)`. The module variable can be namespaced and the helper gets its value through an argument, but helper validation throws before namespacing.
- evidence: read
- severity: low
- size: function
- cause: module bindings omitted from helper name resolution
- confidence: sure

## Combining shader patches can produce conflicting module diagnostics
- where: src/gpu/wgsl/shader-scope.ts:16 (shaderDirectives)
- scenario: Cue two shader patches individually valid on the same GPU mix, one whose helpers begin with `diagnostic(off, derivative_uniformity);` and one with `diagnostic(warning, derivative_uniformity);`. Both directives are hoisted to the shared module and the kernel's exact-string deduplication keeps both. WGSL rejects conflicting controls for the same rule in one scope, so combining the patches loses the GPU pipeline.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts
- size: design
- cause: runner diagnostic settings promoted to one module scope
- confidence: sure

## A Unicode line separator can make comment stripping erase shader statements
- where: src/gpu/wgsl/source.ts:10 (withoutComments)
- scenario: Paste a shader body with `// write result`, a U+2028 line separator, and `out.y = 1.0;` on that next line. WGSL ends the line comment at U+2028. The stripper ends it only at CR or LF, so the output write is blanked and the GPU returns the field's default zero instead of one.
- evidence: read
- severity: low
- size: line
- cause: incomplete line-break character class
- confidence: sure

## A comparison on an array-named field breaks table argument parsing
- where: src/gpu/wgsl/source.ts:52 (callArgs)
- scenario: Define `struct Settings { array: f32 }`, set `let s = Settings(0.25);` in the shader body, and read `table_grid(select(0, 1, s.array < 0.5), 0)`. The field name is legal and the first coordinate should be 1. The parser treats the less-than after array as a template opener, so neither closing parenthesis closes the call and shaderPatch throws.
- evidence: read
- severity: medium
- size: function
- cause: template detection ignores member access and unmatched angles
- confidence: sure

## Files read

src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/shader-bindings.ts
src/gpu/wgsl/shader-scope.ts
src/gpu/wgsl/source.ts

<!-- done: 9 findings, files read: 5 -->
