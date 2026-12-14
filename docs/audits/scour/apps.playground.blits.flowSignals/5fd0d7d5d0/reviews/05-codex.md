## Compact code previews change where line comments end
- where: apps/playground/src/blits/ast.ts:44 (flatCode)
- scenario: Enter a multiline function patch body starting with a short comment, such as `p=>{// ramp\nreturn {glow:p}}` with a real newline. The preview folds the newline into the comment's gap, showing `p=>{// ramp return …` as if the return were part of the comment. The sampler actually runs that return.
- evidence: read
- severity: low
- size: function
- cause: collapsing token gaps across line comments
- confidence: sure

## Calling around through an alias hides the pointer input
- where: apps/playground/src/blits/flowSignals.ts:235 (Builder.inputs)
- scenario: Use `(s, set) => { const near = around; return near(3)(s, set); }` as a weight. The weight follows the pointer and compilation registers its pointer dependency, but the flow and its channel fold show the expression with no signal input. The equivalent direct call displays an around input.
- evidence: read
- severity: medium
- size: function
- cause: alias fallback recognizes only level
- confidence: sure

## An arrow's parameters can crowd its result out of the flow label
- where: apps/playground/src/blits/flowSignals.ts:83 (bodyOf)
- scenario: Give a target the valid expression `(s, cutoff = Math.round(2.8)) => s.col < cutoff`. The regex stops at the closing parenthesis of `Math.round`, then clipping shows only the signature. The label should extract the comparison as it does for simpler parameters.
- evidence: read
- severity: low
- size: function
- cause: arrow body extraction ignores parsed parameter boundaries
- confidence: sure

## Pointer-only weights use the current pointer position when scrubbing back
- where: apps/playground/src/blits/expr.ts:116 (compileIn)
- scenario: Pick the editor's “around the pointer” weight, play with the pointer over one dot, move to a distant dot and scrub backward using native seek. The former dot loses the recorded-time glow because the bare signal has no input mark, so blits never records its weight. Inline `(s, set) => around(3)(s, set)` has the same issue: `readsBy` adds a ball for lane invalidation, but the watched ball is also unmarked. History should replay the weight sampled at the earlier pointer position, as it does for level input.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/pointer.ts
- size: function
- cause: pointer ball dependencies lack the input mark used by history
- confidence: sure

## Rewiring an inline around call can freeze a live radius
- where: apps/playground/src/blits/flowSignals.ts:217 (Builder.signal)
- scenario: Add a `size` level and use `(s, set) => around(2 + level("size")())(s, set)` as weight. Drag the nested around node's output onto another voice in Both. Wiring copies only the around call, so the destination evaluates the radius once at compilation while the original follows subsequent slider changes. The offered output should preserve live evaluation of the radius or withhold that fragment from wiring.
- evidence: read
- severity: medium
- size: function
- cause: the reuse check tests lexical bindings but ignores evaluation timing
- confidence: sure

## Flow shows span hints on members whose owner ignores them
- where: apps/playground/src/blits/params.ts:145 (voiceParams)
- scenario: Import a composition with a voice held by a regular owner and `hints: { faster: 2, ballast: true }`, as when editing a composition's parent kind in its JSON. Loading accepts the hints and cueing ignores them because the parent is not a span. The flow lists “faster 2×” and “ballast yes” as voice parameters anyway. A nested group has the same problem through `groupParams`.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/flow.ts
- size: function
- cause: hint display ignores the parent's kind
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 6 findings, files read: 4 -->
