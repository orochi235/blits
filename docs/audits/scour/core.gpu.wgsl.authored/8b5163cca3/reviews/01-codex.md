## A comparison can prevent a parenthesized binding from being rewritten
- where: src/gpu/wgsl/source.ts:133 (constructorEnd)
- scenario: A shader body declares `let array = 0.0;` and tests `if array < phase && phase > (params).threshold { out.x = 1.0; }`. The backward scan treats the first comparison's `<` after `array` as a template opener for the second comparison's `>`, crossing the logical operator. The kernel is left with the undeclared `params` receiver instead of its bound threshold and fails compilation.
- evidence: read
- severity: medium
- size: function
- cause: backward template matching ignores expression boundaries
- confidence: sure

## The Bézier solver can accept the starting guess near a flat midpoint
- where: src/gpu/wgsl/easing.ts:35 (blits_bezier)
- scenario: Use `cubic-bezier(1, 0, 0, 1)` on a 0-to-1 animation and sample at the exactly representable f32 progress `0.5 + 2^-24`. With separately rounded f32 operations, Horner evaluation at the initial guess `t = u` rounds its intermediate factor to 1, so the computed x is exactly u and the shader returns approximately 0.5. The curve has `x(t) = 0.5 + 4*(t - 0.5)^3`, so the CPU instead finds t near 0.50246 and returns approximately 0.50369. This is a continuous curve at the same input on both sides.
- evidence: read
- severity: low
- size: function
- cause: cancellation in the x polynomial near a stationary point
- confidence: sure

## Files read

src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/source.ts

<!-- done: 2 findings, files read: 5 -->
