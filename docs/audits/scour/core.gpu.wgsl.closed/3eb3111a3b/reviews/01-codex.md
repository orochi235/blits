## Scientific notation is rewritten as a helper reference

- where: src/gpu/wgsl/shader-scope.ts:5 (tokens)
- scenario: Define `const e3 = 2.0;` in a shaderPatch's helpers and write `out.x = e3 + 1e3;` in its body, with a CPU result of 1002. The tokenizer reads the exponent of `1e3` as the identifier `e3`. The renamer inserts the scope prefix inside the literal and the resulting shader fails validation.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/shader-scope.ts
- size: function
- cause: numeric literals are split into punctuation and identifiers
- confidence: sure

## A helper named params hides the runner's parameter reads

- where: src/gpu/wgsl/shader-scope.ts:51 (shaderScope)
- scenario: A shaderPatch declares `params: { gain: 'f32' }` and helper source `const params = 0.5; fn factor() -> f32 { return params; }`. Its body sets `out.x = params.gain * factor();`. The module constant can be scoped independently, but shaderScope also prefixes the body's `params` receiver. The later binder no longer recognizes `params.gain`, so validation fails instead of producing half the bound gain.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/shader-scope.ts
- size: line
- cause: parameter receiver omitted from the runner inputs
- confidence: sure

## Namespacing a helper can invalidate WGSL attribute arguments

- where: src/gpu/wgsl/shader-scope.ts:49 (shaderScope)
- scenario: Use a helper struct `struct Sample { @location(0) @interpolate(flat) index: u32, }`, a helper `fn flat() -> u32 { return 2u; }`, and the body `out.x = f32(Sample(flat()).index);`. The renamer changes `flat` inside the interpolation attribute to the scoped function name. The attribute requires an interpolation mode keyword, so the generated module fails validation.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/shader-scope.ts
- size: function
- cause: attribute protection covers the attribute name alone
- confidence: sure

## A stepped easing can miss its step at an exact frame boundary

- where: src/gpu/wgsl/easing.ts:71 (blits_ease)
- scenario: Sample a 1000 ms tween from 0 to 100 with `ease: { steps: 100 }` at 530 ms. The CPU product `0.53 * 100` is 53. The f32 progress is approximately 0.5299999714 and the f32 product is 52.9999961853. The shader floors to 52 and displays the previous plateau at the scheduled step.
- evidence: read
- severity: medium
- fix: src/gpu/runners/motion.ts, src/gpu/runners/keys.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: step selection uses normalized f32 progress
- confidence: sure

## Rounded linear easing breakpoints can fire a jump early

- where: src/gpu/wgsl/easing.ts:51 (blits_ease_points)
- scenario: Tween 0 to 100 over 1000 ms using `{ linear: [0, [0, 0.1 + 0.2], [1, 0.1 + 0.2], 1] }`, with the jump at the sum of two phase lengths. At 300 ms the CPU progress 0.3 is still below 0.30000000000000004, so the output is 0. Both breakpoints and progress coincide in f32. The GPU takes the last matching point and outputs 100.
- evidence: read
- severity: low
- fix: src/gpu/runners/motion.ts, src/gpu/runners/keys-pack.ts, src/gpu/runners/keys.ts
- size: design
- cause: f32 quantization turns a pre-jump sample into an exact breakpoint match
- confidence: sure

## A flat cubic Bézier can amplify progress rounding near its midpoint

- where: src/gpu/wgsl/easing.ts:25 (blits_bezier)
- scenario: Tween 0 to 1000 over 1000 ms with `{ bezier: [1, 0, 0, 1] }` and sample at 500.00002 ms. The shader rounds normalized progress to 0.5 and immediately returns 0.5. Since this curve's x is `0.5 + 4 * (t - 0.5)^3`, the CPU parameter is about 0.50171 and the output is about 502.56. The shader comment's parameter-error bound fails around the horizontal tangent of x.
- evidence: read
- severity: low
- fix: src/gpu/runners/motion.ts, src/gpu/runners/keys.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: the inverse near a stationary x magnifies f32 progress error
- confidence: sure

## A glide can move backwards on its first GPU sample after release

- where: src/gpu/wgsl/closed.ts:61 (blits_closed_coast)
- scenario: Glide a map coordinate from 100000.004 with positive velocity 0.02, `ms: 200`, and `settle: 0`. At release the shader displays the packed origin 100000.0078125. The goal 100000.008 packs to that same number, but at 1 ms the shader subtracts about 0.00398 and rounds down to 100000. CPU motion has advanced and still rounds to 100000.0078125. The bounded COAST branch repeats the reconstruction when the same fling ends within its bounds.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/closed.ts
- size: function
- cause: reconstructing the release offset from velocity assumes packing preserved goal minus origin
- confidence: sure

## A bounded glide skips a hard stop that occurs at release

- where: src/gpu/wgsl/closed.ts:185 (closedWgsl)
- scenario: Glide a `vec(2, sum())` channel from `[100, 50]`, velocity `[200, 0.05]`, bounds `[[0, 0], [100, 100]]`, `ms: 1000`, `edge: 'stop'`, and `settle: 0.1`. At release the CPU stops the first axis immediately at 100. The second axis is within settle in both distance and speed, so the CPU snaps to `[100, 50.05]`. The GPU skips the bound solver at zero elapsed time. It tests the original speed of 200, declines to snap, and emits `[100, 50]`.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/closed.ts
- size: function
- cause: the zero-time shortcut ignores the velocity change at an immediate hard stop
- confidence: sure

## Files read

src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/shader-scope.ts

<!-- done: 8 findings, files read: 3 -->
