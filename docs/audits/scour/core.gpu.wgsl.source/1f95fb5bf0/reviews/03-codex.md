## A helper cannot read a field from its own module constant named params
- where: src/gpu/wgsl/shader-bindings.ts:72 (checkHelpers)
- scenario: A shaderPatch declares a voice parameter gain and supplies helpers `struct Settings { gain: f32, } const params = Settings(0.25); fn factor() -> f32 { return params.gain; }`. Its body multiplies `factor()` by the voice's `params.gain`. Construction throws that the helper can only read params.gain in the body. The helper's read resolves to its own module constant and should return 0.25.
- evidence: read
- severity: medium
- size: function
- cause: helper binding validation tracks only function arguments and block locals
- confidence: sure

## A struct constructor in a helper is mistaken for a per-voice table call
- where: src/gpu/wgsl/shader-bindings.ts:53 (checkHelpers)
- scenario: Declare a table named grid and add helpers `struct table_grid { x: f32, y: f32, } fn coordinate(x: f32) -> f32 { return table_grid(x, 0.0).x; }`. The body can use `table_grid(coordinate(phase), 0.0)` to sample the table. Construction throws on the struct constructor in coordinate even though the helper requires no per-voice table data.
- evidence: read
- severity: low
- size: function
- cause: table call validation recognizes module functions but omits constructors
- confidence: sure

## A local named blits_table shadows generated table lookups
- where: src/gpu/wgsl/shader-bindings.ts:27 (withTables)
- scenario: With a grid table, write `let blits_table = 0.0; out.x = table_grid(blits_table, 0.0);` to sample the first cell. The rewrite calls the local scalar as `blits_table(...)`, and the shader cannot compile.
- evidence: read
- severity: medium
- size: function
- cause: table lookup expansion emits an unqualified helper name into authored local scope
- confidence: sure

## Parenthesized subject and output receivers lose their field bindings
- where: src/gpu/wgsl/source.ts:70 (prefixed)
- scenario: Declare a subject field x and write `out.x = (subject).x;` in a shaderPatch. The output field becomes o_x, but the read still names x even though the generated Subject struct declares s_x. Grouping a subject expression should preserve the field read. A grouped output assignment `(out).x = subject.x;` has the same problem on the other side.
- evidence: read
- severity: medium
- size: function
- cause: field rewriting requires the receiver identifier to be immediately before the dot
- confidence: sure

## Explicit function storage makes a helper's local params binding unreadable
- where: src/gpu/wgsl/shader-bindings.ts:78 (checkHelpers)
- scenario: Declare a voice parameter gain and a helper `fn factor() -> f32 { var<function> params = Settings(0.25); return params.gain; }`, with Settings a helper struct containing gain. Construction throws on the field read because the token before params is `>`. The equivalent declaration `var params = Settings(0.25);` passes and returns 0.25.
- evidence: read
- severity: low
- size: function
- cause: local binding recognition requires an adjacent declaration keyword
- confidence: sure

## A steps tween can stay one step behind on the GPU at an exact clock boundary
- where: src/gpu/wgsl/easing.ts:71 (blits_ease)
- scenario: Use a 1,000 ms tween from 0 to 100 with `{ steps: 100, jump: 'end' }` and sample it 530 ms after release. The CPU floors `(530 / 1000) * 100` to 53. The shader rounds progress to about 0.5299999714, then rounds the product to about 52.999996 before applying floor. It displays step 52 instead of 53 at the boundary.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/closed.ts
- size: design
- cause: step selection floors a product computed from rounded normalized progress
- confidence: sure

## Files read

src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/shader-bindings.ts
src/gpu/wgsl/shader-scope.ts
src/gpu/wgsl/source.ts

<!-- done: 6 findings, files read: 5 -->
