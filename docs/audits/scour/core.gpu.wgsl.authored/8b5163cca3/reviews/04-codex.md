## A local named f32 can break a table call's generated casts
- where: src/gpu/wgsl/authored.ts:241 (boundBody)
- scenario: In a shader with a grid table, write `let f32 = phase; out.v = table_grid(f32, 0);`. The local is a valid use of a predeclared name and the table call takes the local's value as its column. The rewrite puts `f32(f32)` and `f32(0)` within that local's scope, where the call target resolves to the local value. The shader should compile and look up the given coordinates.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: injected casts use a shadowable name
- confidence: sure

## Scoping a helper can rewrite a WGSL address-space name
- where: src/gpu/wgsl/authored.ts:277 (scopedHelpers)
- scenario: Give a shader helpers `var<private> cursor: f32; fn private() -> f32 { return cursor; }` and use `out.v = private();`. The function declaration and call need a prefix, while `private` in the variable template is the address-space enumerant. The scoper treats all three as the module function and emits an invalid address space for the variable.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: template enumerants treated as lexical references
- confidence: sure

## An unbounded glide loses early travel when the rest point is far from its origin
- where: src/gpu/wgsl/closed.ts:184 (sprung)
- scenario: Release an unbounded glide at 0 px with velocity 1000 px/s, a 1000 ms coast constant, and sample 0.10001 ms into the coast (for example, in a frame just after a staggered release). The CPU gives roughly 0.100005 px. The shader computes the tiny travel by adding 1000 to an already-rounded distance near -1000, so the nearest possible separately rounded results are about 0.0999756 and 0.1000366 px. Either misses the documented agreement tolerance at that position.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: cancellation against the rest position
- confidence: sure

## Copying the subject loses its documented field names
- where: src/gpu/wgsl/authored.ts:225 (boundBody)
- scenario: With `fields: { x: 'f32' }`, write `let cell = subject; out.v = cell.x;` in a shader patch. The copy of the subject is allowed through unchanged and has the kernel's `s_x` field, while the access through `cell` keeps the authored name `x`, so the shader fails to compile. Reading the same documented field directly through `subject.x` works.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts
- size: design
- cause: field binding depends on the receiver's spelling
- confidence: sure

## Files read

src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/source.ts

<!-- done: 4 findings, files read: 5 -->
