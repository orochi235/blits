## Binding a grouped receiver can merge it with a control keyword
- where: src/gpu/wgsl/authored.ts:189 (boundMembers)
- scenario: A shader body uses `if(subject).x > 0.0 { out.v = 1.0; }`. The receiver rewrite consumes the opening parenthesis that separated `if` from its condition and emits `ifsubject.s_x > 0.0`. Kernel compilation fails for a valid condition.
- evidence: read
- severity: medium
- size: line
- cause: receiver replacement removes a token separator
- confidence: sure

## Scoping helper names can corrupt a variable's address space
- where: src/gpu/wgsl/authored.ts:260 (scopedHelpers)
- scenario: A helper module declares `const private = 2.0; var<private> scratch: f32;` and uses the constant to initialize scratch in a helper function. The scoper prefixes both occurrences of `private`, turning the address space in `var<private>` into an unrecognized name. The address-space spelling should survive while the constant and its references are renamed.
- evidence: read
- severity: low
- size: function
- cause: address-space tokens are treated as scoped identifiers
- confidence: sure

## A nearly flat Bézier loses its midpoint offset when packed for the GPU
- where: src/gpu/wgsl/easing.ts:35 (blits_bezier)
- scenario: Use `{ bezier: [0.99999999, 0, 0, 1] }` at exactly half progress in a tween from 0 to 1. Packing rounds the first x control point to 1, so the WGSL gets zero residual at parameter 0.5 and returns 0.5. The CPU curve has x(0.5) about 3.75e-9 below 0.5 and solves at parameter about 0.50098, yielding about 0.50147. The time itself is exact and the CPU values at its adjacent f32 times also differ from 0.5. The earlier ruling covers rounding progress on a fixed curve, while this case rounds a control point and changes the curve.
- evidence: read
- severity: low
- fix: src/gpu/runners/motion.ts, src/gpu/runners/keys.ts
- size: design
- cause: f32 packing erases a control-point offset near a flat derivative
- confidence: sure

## The overdamped spring loses position accuracy just above the series cutoff
- where: src/gpu/wgsl/closed.ts:51 (blits_closed_over)
- scenario: An overdamped spring with roots -1 and -1.0087890625, release speed 1000, and release position equal to target is sampled at 125 ms. With z = 0.0010986328125, even a correctly rounded f32 exp(-z) makes the quotient about 6.6e-6 too large. That shifts the position by about 0.00073. A target near -110.25 puts the result near zero, where the discrepancy exceeds the documented CPU/GPU tolerance.
- evidence: read
- severity: low
- size: function
- cause: subtraction from one cancels most bits of the exponential
- confidence: likely

## A comparison within an array length can prevent binding a later subject field
- where: src/gpu/wgsl/source.ts:128 (constructorEnd)
- scenario: Use `if array<f32, (select(1, 2, 0 < 1))>(0.0, 1.0)[0] > (subject).x { out.v = 1.0; }`. The backwards scan from the comparison counts the less-than inside the grouped array length as an opening template angle. It then mistakes the actual array opening angle for the match for the comparison. The binder leaves `(subject).x` in the generated WGSL, where the subject field is named `s_x`.
- evidence: read
- severity: low
- size: function
- cause: backwards angle scan ignores parenthesis nesting
- confidence: sure

## Files read

src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/source.ts

<!-- done: 5 findings, files read: 5 -->
