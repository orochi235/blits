## A stepped tween can miss its jump at an exact millisecond boundary
- where: src/gpu/wgsl/easing.ts:71 (blits_ease)
- scenario: Tween from 0 to 22 over 220 ms with `ease: { steps: 22 }` and sample at 130 ms. The CPU floors `(130 / 220) * 22` to 13. With correctly rounded f32 arithmetic, the shader rounds the quotient down to 0.5909090638, then rounds its product to 12.9999990463 and floors it to 12. The displayed value is a full step behind at this boundary.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/closed.ts
- size: function
- cause: flooring a rounded normalized time product at a discontinuity
- confidence: sure

## WGSL helper types named after runner inputs are left unresolved in generic types
- where: src/gpu/wgsl/shader-scope.ts:96 (shaderScope)
- scenario: Give a shader patch `helpers: 'alias subject = f32;'` and the body `let samples = array<subject, 2>(1.0, 2.0); out.y = samples[0];`. The alias declaration is namespaced but the array element type remains `subject`, the runner parameter name. The generated shader cannot resolve the type and fails compilation.
- evidence: read
- severity: low
- fix:
- size: function
- cause: name-based exception mistakes type references for runner value reads
- confidence: sure

## Helpers cannot use an authored type constructor that shares a table name
- where: src/gpu/wgsl/shader-bindings.ts:58 (checkHelpers)
- scenario: Declare a table named `grid` and helpers `alias table_grid = vec2f; fn point() -> vec2f { return table_grid(1.0, 0.0); }`. Use `point()` for the coordinates of a body-level table lookup. The helper calls its own type constructor, but construction throws that `table_grid` is readable only in the shader body. An authored struct constructor with that name fails the same way.
- evidence: read
- severity: low
- fix:
- size: function
- cause: helper validation recognizes function declarations but omits type constructors
- confidence: sure

## A comparison on a field named vec2 breaks table argument parsing
- where: src/gpu/wgsl/source.ts:54 (callArgs)
- scenario: Define an authored helper struct `struct Mask { vec2: f32 }` and write `let mask = Mask(phase); out.y = table_grid(select(0, 1, mask.vec2 < 0.5), 0);`. The table argument reader treats the less-than after the member name as a template opener. It never sees a matching angle and throws that the table call has no closing parenthesis.
- evidence: read
- severity: low
- fix:
- size: function
- cause: template detection keys on the preceding word without checking context or a matching closer
- confidence: sure

## Valid WGSL whitespace can prevent table binding and directive hoisting
- where: src/gpu/wgsl/shader-bindings.ts:22 (withTables)
- scenario: Insert U+200E LEFT-TO-RIGHT MARK between `table_grid` and `(` in a copied shader. The tokenizer recognizes it as WGSL whitespace, but the JavaScript call regex leaves an unresolved `table_grid` in the emitted shader. The same character before a helper's leading `enable f16;` prevents hoisting, and after the trailing comma of `table_grid(1, 0, …)` it gets mistaken for a third argument.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/shader-scope.ts, src/gpu/wgsl/source.ts
- size: function
- cause: table and directive readers use JavaScript whitespace rules instead of WGSL's
- confidence: sure

## A spring can lose its small starting position on the first sample after release
- where: src/gpu/wgsl/closed.ts:189 (closedWgsl)
- scenario: Use the large-coordinate spring from test/gpu/motion.gpu.ts, `from: 1, to: 1e8, stiffness: 100, damping: 2`, with zero starting velocity. At 0 ms the shader returns 1 directly. At 0.02 ms the CPU has moved to about 3, while the shader has already rounded `origin - goal` to `-1e8`. Reconstructing position by adding the goal to the rounded displacement limits the result to multiples of 8 at this scale and cannot return the small positive position.
- evidence: read
- severity: low
- fix:
- size: function
- cause: forming and cancelling a large f32 displacement near release
- confidence: sure

## Files read

src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/shader-bindings.ts
src/gpu/wgsl/shader-scope.ts
src/gpu/wgsl/source.ts

<!-- done: 6 findings, files read: 5 -->
