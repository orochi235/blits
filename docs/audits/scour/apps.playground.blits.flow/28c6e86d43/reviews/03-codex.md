## Blend steps show the selector as each member's weight
- where: apps/playground/src/blits/flow.ts:88 (flowOf)
- scenario: Give a two-voice blend a selector level of 0. The flow routes that same level to the amount port on both members' blend steps. The first member receives weight 1 and the second receives 0. The diagram should show the per-member share calculation or identify the input as a selector and show each member's stop.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: blend selector wired to weight port without member share
- confidence: sure

## Imported IDs can make an ownership edge disappear
- where: apps/playground/src/blits/flowSignals.ts:123 (Builder.edge)
- scenario: Import groups with IDs `a` and `a->voice:b`, owning voices with IDs `b->voice:c` and `c` respectively. The loader accepts these distinct nonempty IDs. Both ownership edges serialize as `group:a->voice:b->voice:c`, so the builder keeps only one and the missing owner also disappears from that voice's channel fold.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/both.ts
- size: line
- cause: unescaped delimiters in composite edge IDs
- confidence: sure

## Both leaves a grouped voice's processing steps outside its group
- where: apps/playground/src/blits/both.ts:25 (bothOf)
- scenario: Open the Owner Fade preset in Both. The owner box includes the child's voice card, but the child's stagger step remains a top-level node. The signal path therefore leaves the box to apply the child's delay. The box should include the child's processing steps as part of the voice it holds.
- evidence: read
- severity: low
- fix:
- size: function
- cause: box membership copied from the timing-only diagram
- confidence: sure

## A backtick-quoted level name loses its dependency and missing-level warning
- where: apps/playground/src/blits/flowSignals.ts:86 (levelNameOf)
- scenario: Use ``level(`pressure`)`` as a weight. It reads the same level as `level('pressure')`, but the AST uses a template literal and the builder draws an unconnected expression. If the level is absent the expression reads zero without the red missing-level node that the same single-quoted name would show.
- evidence: read
- severity: low
- fix:
- size: function
- cause: static template literals are excluded from level-name recognition
- confidence: sure

## Signal labels erase option spreads
- where: apps/playground/src/blits/flowSignals.ts:93 (argText)
- scenario: Use `slew(level('x'), {...{riseMs: 500}})` as a weight. The rise takes 500 ms, but the spread has an `argument` instead of a `key` and `value`, so the node reads `slew( )` and makes the configured rise indistinguishable from an omitted one.
- evidence: read
- severity: low
- fix:
- size: line
- cause: object members assumed to be ordinary properties
- confidence: sure

## An extracted signal can lose the receiver its callback captures
- where: apps/playground/src/blits/flowSignals.ts:173 (Builder.signal)
- scenario: Use `({ gain: 0.8, make() { return gate(() => this.gain, 0.5); } }).make()` as a weight. The gate works in place, but the builder offers the bare gate call as a wire source because its free-identifier check ignores `this`. Wiring that node to another voice recompiles its callback with an undefined receiver, so its weight faults and falls back to zero. The nested call should only be offered when it can run with its original bindings.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/ast.ts
- size: function
- cause: free-identifier check omits lexical receivers
- confidence: sure

## The diagram drops the output function from function patch parameters
- where: apps/playground/src/blits/params.ts:41 (patchParams)
- scenario: Change an `fn` patch's sampler from `() => ({ glow: 0.2 })` to `() => ({ glow: 0.8 })` with the same period and writes. The voice card shows identical parameters even though the sampled output changes; it lists snippets for state and step, but omits the required `at` parameter entirely.
- evidence: read
- severity: low
- fix:
- size: line
- cause: function patch summary skips its sampler
- confidence: sure

## Motion parameters flatten vector bounds into a single list
- where: apps/playground/src/blits/params.ts:53 (patchParams)
- scenario: An offset glide with bounds `[[-100, -50], [100, 50]]` displays `-100,-50,100,50`. The summary loses the minimum and maximum vector boundaries, making a pair of two-axis bounds read as one four-number vector.
- evidence: read
- severity: low
- fix:
- size: line
- cause: array string coercion flattens nested tuples
- confidence: sure

## Custom span fits hide the code that distinguishes them
- where: apps/playground/src/blits/params.ts:106 (fitText)
- scenario: Compare a span whose custom fit returns the incoming plan with one whose custom fit changes the children's rates. Both cards display `fit code`, so neither the Flow tab nor the Both box summary shows the configured fit value. The summary should distinguish custom fits by their authored expression, as it does for expression-valued motion options.
- evidence: read
- severity: low
- fix:
- size: line
- cause: custom fit summaries retain only the kind
- confidence: sure

## Files read

apps/playground/src/blits/both.ts
apps/playground/src/blits/flow.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 9 findings, files read: 4 -->
