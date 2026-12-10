## A shader parameter falsely blocks reads from a helper's own module variable
- where: src/gpu/wgsl/shader-bindings.ts:74 (checkHelpers)
- scenario: Declare a patch scalar named `gain`, use it in the shader body, and define helpers as `struct Settings { gain: f32, } var<private> params: Settings; fn read() -> f32 { return params.gain; }`. The patch constructor rejects the helper read as a body binding even though the helper resolves it to its own module variable.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/shader-scope.ts
- size: function
- cause: helper binding check tracks local declarations and arguments but omits module variables
- confidence: sure

## A helper cannot construct its own struct when its name matches a table accessor
- where: src/gpu/wgsl/shader-bindings.ts:53 (checkHelpers)
- scenario: Declare a patch table named `grid` and helpers `struct table_grid { x: f32, y: f32, } fn origin() -> f32 { return table_grid(0.0, 0.0).x; }`. The patch constructor rejects the valid struct constructor call as a body-only table read. Within the helpers it should resolve to the authored struct, just as a same-named authored function would.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: recognizes authored functions but omits authored type constructors
- confidence: sure

## Helper types named after runner inputs are left unresolved in the shader body
- where: src/gpu/wgsl/shader-scope.ts:81 (shaderScope)
- scenario: Define `struct subject { value: f32, }` in helpers and write `let p: subject = subject(2.0); out.y = p.value;` in the body. The module declaration and constructor call get the namespace prefix, while the type annotation still names `subject`, so pipeline compilation fails. Runner input references use the value namespace and can be preserved while renaming this type reference.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: treats every non-call use of an input spelling as a runner variable
- confidence: sure

## A subject field named var can trigger a false reserved-name error
- where: src/gpu/wgsl/shader-bindings.ts:96 (shaderBindings)
- scenario: Declare subject field `var` and scalar parameter `gain`. In the body write `out.y = select(0.0, 1.0, subject.var < 0.5) + select(0.0, 1.0, phase > params.gain);`. The declaration regex reads from the field `var` through the later comparison's `>`, then mistakes `params` for a declared local. The supported field name and ordinary comparisons should bind and compile.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: declaration regex matches field accesses and treats unrelated comparisons as an address-space qualifier
- confidence: sure

## A comparison after a shadowed WGSL type name breaks table argument parsing
- where: src/gpu/wgsl/source.ts:52 (callArgs)
- scenario: Write `let vec2 = subject.x; out.y = table_grid(select(0, 1, vec2 < 0.5), 0);`. WGSL can use the predeclared name `vec2` for this local scalar. The table parser pushes a template closer for the comparison and then ignores both closing parentheses while waiting for `>`. It throws that the call has no closing parenthesis instead of reading the selected column.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: an identifier allowlist substitutes for template disambiguation
- confidence: sure

## Conflicting shader diagnostic settings are emitted into the same module
- where: src/gpu/wgsl/shader-scope.ts:17 (shaderDirectives)
- scenario: Play two shader patches together with helper directives `diagnostic(off, derivative_uniformity);` and `diagnostic(warning, derivative_uniformity);` respectively. Each works alone. The directives are hoisted as different strings, so the kernel keeps both and WGSL rejects conflicting module-level controls for the same rule. Combining patches should preserve valid diagnostic controls for their authored helpers.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts
- size: design
- cause: module-scoped controls from different patches are combined by exact string equality
- confidence: sure

## A stepped tween can jump one step earlier on the GPU than on the CPU
- where: src/gpu/wgsl/easing.ts:71 (blits_ease)
- scenario: A 1,000 ms tween from 0 to 100 with `ease: { steps: 100 }` sampled at 290 ms produces 29 on the GPU and 28 on the CPU. The WGSL f32 multiplication rounds the product to 29 before flooring. The CPU multiplication gives 28.999999999999996 and floors to 28. A switch between CPU and GPU evaluation should keep the same step at the same playhead time.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts, src/gpu/wgsl/closed.ts
- size: design
- cause: discontinuous step selection floors independently rounded products
- confidence: sure

## Files read

src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/shader-bindings.ts
src/gpu/wgsl/shader-scope.ts
src/gpu/wgsl/source.ts

<!-- done: 7 findings, files read: 5 -->
