## A shader helper named `f` corrupts WGSL float literals
- where: src/gpu/wgsl/shader-scope.ts:5 (tokens)
- scenario: Define `fn f(x: f32) -> f32 { return x * 2.0f; }` in a shader patch's helpers, then call `f(phase)` in its body. The lexer splits the literal's `f` suffix into an identifier and the renamer prefixes it, making the generated shader fail to compile. The suffix should stay part of the literal.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: numeric literals are split into identifier and punctuation tokens
- confidence: sure

## A helper named `position` breaks a built-in position attribute
- where: src/gpu/wgsl/shader-scope.ts:44 (shaderScope)
- scenario: Give a patch helpers with a function named `position` and a shared output struct containing `@builtin(position) clip: vec4f`. Renaming the function also rewrites the attribute's argument to the prefixed function name. WGSL rejects the resulting unknown built-in even when the compute entry point never uses the struct. The attribute should retain the built-in name.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: attribute names are exempted but their enumerant arguments are rewritten
- confidence: sure

## A helper named `params` disables documented parameter reads
- where: src/gpu/wgsl/shader-scope.ts:3 (shaderScope)
- scenario: Declare the scalar parameter `gain`, add `fn params(x: f32) -> f32 { return x * x; }` as a helper, and use `out.x = params(phase) * params.gain;` in the body. Scoping renames both occurrences of `params`. The later binding pass can no longer recognize the parameter read, leaving a member access on the renamed function and causing shader compilation to fail. Only the function call should be renamed.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: the synthetic parameter namespace is missing from the reserved body inputs
- confidence: sure

## A hard stop at release prevents the GPU from settling the other axis
- where: src/gpu/wgsl/closed.ts:185 (closedWgsl)
- scenario: Release a two-axis glide at `[100, 0]` with velocity `[100, 0.5]`, bounds `[[0, 0], [100, 100]]`, `edge: 'stop'`, `ms: 1000` and `settle: 1`. The CPU processes the first axis's immediate impact at elapsed zero, so both axes are within settle and it returns `[100, 0.5]`. The shader skips the bound solver at elapsed zero and tests the raw outward speed of 100, so it returns `[100, 0]` until a later sample.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: the zero-time shortcut bypasses the bound law's immediate impact
- confidence: sure

## A tween loses visible early progress when its remaining share rounds near one
- where: src/gpu/wgsl/closed.ts:145 (closedWgsl)
- scenario: Sample a linear tween from 0 to 1048576 at 0.1 ms into its 10000 ms duration. The CPU gives about 10.48576. The shader first rounds `1 - u` to f32 and subtracts the scaled displacement from the goal, returning 10.5. Using forward progress to interpolate from the origin would preserve the precision of this early sample.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: cancellation from computing early progress as a rounded remaining share
- confidence: sure

## Bézier inversion loses output precision near a vertical endpoint
- where: src/gpu/wgsl/easing.ts:38 (blits_bezier)
- scenario: Evaluate `{ bezier: [1, 0, 1, 0] }` at the exactly representable progress `1 - 2 ** -24`. The CPU inverts `x(t) = 1 - (1 - t)^3` to `t = 1 - 1/256`. In f32, even `t = 1 - 9/2048` produces the same rounded x as the requested progress. The bisection treats equality there as an upper bound, excluding the actual root and putting the y value (`t^3`) off by more than 0.001. Evaluating the small residual relative to the endpoint would let the search distinguish these parameters.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: rounding x before comparison near a flat part of the time polynomial
- confidence: likely

## Files read

src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/shader-scope.ts

<!-- done: 6 findings, files read: 3 -->
