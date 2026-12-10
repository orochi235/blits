## Ordered stacks silently discard excess folded-color layers without the GPU warning
- where: src/gpu/kernel.ts:135 (kernel)
- scenario: Fill a two-layer stack, then give it a third weighted color that is already folded, such as the output of a free blend. The stack fold treats its negative color tag as a visible contribution and drops it at capacity, but the diagnostic only sets its flag when the tag is positive. Development should report an overflow for either representation of a visible layer.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: overflow and layer admission use different coverage tests
- confidence: sure

## A shader helper named params breaks scalar reads in the shader body
- where: src/gpu/kernel.ts:113 (kernel)
- scenario: Declare the scalar gain and a WGSL helper named params, then write `out.x = params(params.gain);` to pass that scalar into the helper. Scoping rewrites both occurrences of params before the binding pass, so the call is namespaced correctly but its argument is left as a member read on a function. The shader should compile with the argument bound to the scalar.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/shader-scope.ts
- size: function
- cause: helper scoping fails to reserve the scalar parameter namespace
- confidence: sure

## Runner caching retains every stock write-set variant for the mix's lifetime
- where: src/gpu/runner.ts:38 (cachedRunner)
- scenario: In a long-lived mixer with many numeric channels, repeatedly cue and retire waves or keys built for different subsets of enabled channels. Each new subset adds its generated WGSL to the inner map, and retiring the last patch that uses it never releases the entry. Twenty channels already allow over a million subsets, regardless of how few voices are live. The cache should bound its retention of retired variants.
- evidence: read
- severity: low
- size: function
- cause: strong per-mix runner map without eviction
- confidence: sure

## A typed shader can omit the schema for the scalar parameters or tables its callback receives
- where: src/gpu/shader-patch.ts:39 (ShaderSpec)
- scenario: Specify `P = { gain: number }` and read `params.gain` in at, but omit the optional params declaration. The spec and `with({ gain: 2 })` typecheck. Binding ignores gain, and the CPU callback throws when it reads it. The same applies to `T = 'grid'` with an omitted tables declaration. Require the corresponding schemas when the types promise named values.
- evidence: read
- severity: medium
- size: design
- cause: optional runtime declarations for required callback properties
- confidence: sure

## Valid WGSL identifiers in non-ASCII scripts are rejected
- where: src/gpu/kernel.ts:53 (IDENT)
- scenario: Declare a subject field called `速度` for a shader that reads `subject.速度`, or use that name for a numeric GPU channel. The shader constructor throws for the field, and GPU eligibility keeps the channel on the CPU. WGSL accepts those identifier characters and the source prefixer already handles them.
- evidence: read
- severity: low
- fix: src/gpu/shader-patch.ts, src/gpu/wgsl/shader-bindings.ts
- size: function
- cause: ASCII-only validation for WGSL identifiers
- confidence: sure

## Scoping a helper can rewrite a numeric literal in otherwise valid WGSL
- where: src/gpu/kernel.ts:110 (kernel)
- scenario: Declare a WGSL helper named `f`, and write `out.x = f(1.0f);` in its body. The helper scoping pass treats the f32 suffix in `1.0f` as a separate identifier and prefixes it along with the actual call. The emitted literal is invalid and the kernel fails to compile. Numeric literals should pass through unchanged.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/shader-scope.ts
- size: function
- cause: helper tokenization splits identifiers out of numeric literals
- confidence: sure

## A stagger can pull a saturated shader pass index below the i32 ceiling
- where: src/gpu/columns.ts:53 (passBits)
- scenario: Seek an indefinitely looping 1 ms shader patch to pass 2147483649 with named subjects delayed by 0 and 2 ms. Both actual pass indices are at or above 2147483647. The row clamps the anchor pass to 2147483647 before the kernel subtracts the delayed subject's two passes, so that subject receives 2147483645. Its final pass index should saturate to 2147483647.
- evidence: read
- severity: low
- fix: src/gpu/row-clock.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: pass base is saturated before the subject's offset is applied
- confidence: sure

## Files read

src/gpu/bounds.ts
src/gpu/columns.ts
src/gpu/kernel.ts
src/gpu/runner.ts
src/gpu/shader-patch.ts

<!-- done: 7 findings, files read: 5 -->
