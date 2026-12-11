## Helper types named like runner inputs fail inside array declarations
- where: src/gpu/wgsl/shader-scope.ts:96 (shaderScope)
- scenario: Give a shaderPatch the helper `struct subject { x: f32, }` and body `let p = array<subject, 1>(subject(2.0)); out.x = p[0].x;`. The helper declaration and the inner struct constructor are prefixed. The type argument of array stays `subject` because it follows an angle bracket, leaving the GPU compiler without a type there. The shader should write 2.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: runner input exemption also covers uses in template type arguments
- confidence: sure

## A comparison inside a table coordinate can be mistaken for a template
- where: src/gpu/wgsl/source.ts:53 (callArgs)
- scenario: Use `let vec2 = phase; out.x = table_grid(select(0.0, 1.0, vec2 < 0.5), 0.0);` as the shader body for a two-column table. The local shadows the predeclared type name, and its comparison is a valid condition for choosing the column. The argument reader assumes that any angle after the spelling `vec2` opens a template. It leaves a greater-than token on the stack, ignores both closing parentheses, and throws that the table call has no closing parenthesis.
- evidence: read
- severity: low
- fix:
- size: function
- cause: identifies template openers solely by the preceding word
- confidence: sure

## Valid WGSL spacing can prevent table calls from binding
- where: src/gpu/wgsl/shader-bindings.ts:22 (withTables)
- scenario: Paste a directional left-to-right mark (U+200E) between `table_grid` and `(` in the documented table call. WGSL treats that character as whitespace, but JavaScript's regex whitespace class does not. The call is emitted unresolved and the pipeline fails to compile. In a call ending with a trailing comma followed by the same mark, callArgs sees a spurious third argument because it skips the mark while tokenizing but retains it while trimming the final slice.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/source.ts
- size: function
- cause: table parsing mixes WGSL token boundaries with JavaScript whitespace rules
- confidence: sure

## Valid WGSL spacing can strand module directives after declarations
- where: src/gpu/wgsl/shader-scope.ts:20 (shaderDirectives)
- scenario: Supply shader helpers beginning with `enable f16;` preceded by a directional left-to-right mark (U+200E). This is whitespace in WGSL, so the directive is valid at the head of the authored source. The hoister stops immediately and the directive stays in the helpers, which the kernel emits after its own declarations. The compiler rejects the resulting module.
- evidence: read
- severity: low
- fix:
- size: function
- cause: directive hoisting uses JavaScript whitespace rules
- confidence: sure

## Files read
src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/shader-bindings.ts
src/gpu/wgsl/shader-scope.ts
src/gpu/wgsl/source.ts

<!-- done: 4 findings, files read: 5 -->
