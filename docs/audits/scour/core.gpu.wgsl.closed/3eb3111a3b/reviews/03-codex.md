## A shader helper named e breaks scientific-notation literals
- where: src/gpu/wgsl/shader-scope.ts:6 (tokens)
- scenario: Give a shaderPatch the helper `fn e(x: f32) -> f32 { return exp(x); }` and the body `out.v = e(1e-3);`. The tokenizer splits `1e-3` into `1`, `e`, `-`, and `3`, then the rename pass prefixes both occurrences of `e`. The emitted argument is no longer a valid WGSL number, so the patch fails GPU compilation instead of evaluating `exp(0.001)`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: numeric literals split into identifier tokens
- confidence: sure

## A vertical tangent inside a Bézier easing can produce a visibly wrong value
- where: src/gpu/wgsl/easing.ts:25 (blits_bezier)
- scenario: Sample a tween from 0 to 100 with `{ bezier: [1, 0, 0, 1] }` at normalized progress `0.5 + 2**-24`. The forward cubic is `0.5 + 4*(t-0.5)**3`. With separate f32 operations the Horner evaluation at the initial guess `t = u` rounds to `u`, so the exact-residual shortcut outputs about 50. The CPU inverts the cubic to `t ≈ 0.50246` and outputs about 50.369. This is a continuous curve, and the difference exceeds the agreement tolerance even for the same packed progress.
- evidence: read
- severity: low
- fix:
- size: function
- cause: forward cubic cancellation near an interior stationary point
- confidence: sure

## A helper constant named base reads the runner's buffer offset
- where: src/gpu/wgsl/shader-scope.ts:51 (shaderScope)
- scenario: Supply `helpers: 'const base = 2.0;'` and `wgsl: 'out.v = f32(base) * phase;'` to a shaderPatch whose CPU implementation returns `2 * phase`. The declaration is renamed, but the body reference is exempt because `base` is an internal input. The emitted shader reads the runner's u32 buffer offset instead. The factor becomes dependent on buffer placement instead of staying 2. The public shader body contract does not reserve `base` or `sub`.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts, src/gpu/wgsl/shader-bindings.ts
- size: design
- cause: internal runner arguments take precedence over author module declarations
- confidence: sure

## A glide released against a hard edge can miss settling on its release frame
- where: src/gpu/wgsl/closed.ts:185 (closedWgsl)
- scenario: Cue a two-axis glide from `[100, 0]` with velocity `[100, 0.5]`, bounds `[[0, 0], [100, 100]]`, `edge: 'stop'`, `ms: 1000`, and `settle: 1`. The target is `[100, 0.5]`. At release the CPU crossing time on the first axis is zero, so the hard edge zeroes its speed. The second axis is within settle for both distance and speed, so the CPU gives `[100, 0.5]`. The GPU skips solving at zero elapsed, tests the first axis at its original speed of 100, and gives `[100, 0]`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: zero-elapsed shortcut bypasses immediate hard-edge collision
- confidence: sure

## Files read

src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/shader-scope.ts

<!-- done: 4 findings, files read: 3 -->
