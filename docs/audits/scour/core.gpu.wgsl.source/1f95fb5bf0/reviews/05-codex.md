## A local named vec2 makes a table coordinate comparison look like an unclosed template
- where: src/gpu/wgsl/source.ts:54 (callArgs)
- scenario: A shaderPatch with a grid table uses `let vec2 = phase; out.v = table_grid(vec2 < 0.5, 0);` to choose one of two columns. The local can shadow the predeclared type name. The parser treats the comparison's `<` as opening type arguments, misses the outer closing parenthesis, and throws during shaderPatch construction. It should pass the comparison through as the first coordinate, converted to f32 by the existing table rewrite.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: template recognition uses the preceding spelling alone
- confidence: sure

## A helper type named like a runner input fails inside a body type argument
- where: src/gpu/wgsl/shader-scope.ts:96 (shaderScope)
- scenario: A shaderPatch defines `struct subject { value: f32 }` and evaluates `let points = array<subject, 1>(subject(2.0)); out.v = points[0].value;`. The helper struct and direct constructor are renamed, but `subject` inside `array<subject, 1>` remains the runner's value parameter. The resulting shader fails to compile instead of writing 2.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: input exemption tests adjacent tokens instead of type context
- confidence: sure

## Stepped GPU easing can stay on the old step at an exact tween boundary
- where: src/gpu/wgsl/easing.ts:71 (blits_ease)
- scenario: Sample a tween from 0 to 220 with `ms: 220` and `ease: { steps: 22 }` at 130 ms after release. CPU progress times 22 is 13, so the sample lands at 130. With rounded f32 division and multiplication the GPU product is 12.999999046325684, so the GPU holds at about 120 for that sample.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/closed.ts
- size: function
- cause: rounded normalized progress is floored at a discontinuity
- confidence: sure

## Valid WGSL whitespace can prevent a table lookup or a module directive rewrite
- where: src/gpu/wgsl/shader-bindings.ts:22 (withTables)
- scenario: Paste a WGSL table call with a next-line character (U+0085) between `table_grid` and its opening parenthesis. The normal token reader treats that as WGSL whitespace, but the table matcher uses JavaScript's whitespace class and misses the call, leaving an undefined function in the emitted kernel. The same character before or within `enable f16;` can keep shaderDirectives from hoisting the directive to the start of the kernel.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/shader-scope.ts, src/gpu/wgsl/source.ts
- size: design
- cause: source rewrites use different whitespace classes
- confidence: sure

## Files read

src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/shader-bindings.ts
src/gpu/wgsl/shader-scope.ts
src/gpu/wgsl/source.ts

<!-- done: 4 findings, files read: 5 -->
