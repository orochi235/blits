## Destructuring assignment keys create phantom level dependencies
- where: apps/playground/src/blits/ast.ts:169 (freeReferences)
- scenario: With a level named "gain", use the weight `s => { let x; ({ level: x } = { level: 0.5 }); return x; }`. The assignment's left-hand ObjectPattern goes through the generic visitor, and its noncomputed key is counted as a free read of the compiler's `level` binding. The Flow diagram shows "gain" feeding the weight and the compiler marks the callback as depending on the level, although its answer is always 0.5.
- evidence: read
- severity: low
- fix:
- size: function
- cause: assignment patterns traverse noncomputed keys as references
- confidence: sure

## Flattened callback labels hide line breaks that change JavaScript behavior
- where: apps/playground/src/blits/ast.ts:44 (flatCode)
- scenario: In a weight callback, put `return` on its own line followed by `0.5` on the next. The Flow label shows `{ return 0.5 }` although the callback returns undefined and contributes zero. The line break triggers automatic semicolon insertion and needs to remain visible in the summary.
- evidence: read
- severity: low
- fix:
- size: function
- cause: token gap compaction loses significant line breaks
- confidence: sure

## A generated weight with a long sum can prevent the Flow diagram from rendering
- where: apps/playground/src/blits/ast.ts:175 (freeReferences)
- scenario: Import a composition whose weight is `s => s.col + s.col + ...` with thousands of terms generated from a formula. Acorn's binary-operator loop can parse the left-associated chain, but walking the resulting left spine recursively exhausts the browser stack. Although the compiler catches errors in dependency extraction, Builder.field calls freeReferences outside that guard even for a failed weight. The diagram should draw the composition or mark the expression faulted.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/flowSignals.ts
- size: design
- cause: unbounded recursive walks of left-deep syntax trees
- confidence: likely

## Wiring can copy a signal expression that requires its enclosing generator
- where: apps/playground/src/blits/flowSignals.ts:209 (Builder.signal)
- scenario: Enter the weight `(() => { function* make() { return lag((yield level("gain")), { riseMs: 100 }); } const g = make(); const first = g.next(); return g.next(first.value).value; })()`. This synchronously builds a valid lag signal, but Both offers the fragment `lag((yield level("gain")), { riseMs: 100 })` as a wire source. Dropping it on another voice copies it into a standalone weight, which fails to compile because it has no generator context. The whole weight is reusable, while the inner fragment requires the generator.
- evidence: read
- severity: low
- fix:
- size: function
- cause: source reuse checks bindings but ignores syntax requiring an enclosing context
- confidence: sure

## Arrow parameters can push the entire expression body out of the Flow label
- where: apps/playground/src/blits/flowSignals.ts:83 (bodyOf)
- scenario: Compare weights `(s = { col: Math.floor(0) }) => s.col / 2` and `(s = { col: Math.floor(0) }) => 1`. The nested parentheses defeat the prefix regex, and both labels clip to the same parameter text before either body appears. The parsed arrow bodies would show what each weight does. An unparenthesized Unicode parameter such as `élément` also defeats the regex.
- evidence: read
- severity: low
- fix:
- size: function
- cause: arrow summaries strip parameters with a regex instead of using parsed offsets
- confidence: sure

## The Flow diagram shows a patch ease that playback drops
- where: apps/playground/src/blits/params.ts:37 (patchParams)
- scenario: Use Channel Timing to set a keys patch's ease to ease-in, with glow keys at 0 and 1 and no stop or channel ease. The Flow node lists ease-in as the patch ease, while specOf's keys path passes only easeBy and delayBy to keys, so the patch plays with the default linear interpolation. The shown ease should be the one playback uses.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/spec.ts
- size: line
- cause: the authored patch-wide ease is omitted from the keys options
- confidence: sure

## Files read

apps/playground/src/blits/ast.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 6 findings, files read: 4 -->
