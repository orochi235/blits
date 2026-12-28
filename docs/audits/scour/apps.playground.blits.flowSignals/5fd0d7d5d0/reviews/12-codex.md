## Motion option callbacks disappear from the channel fold
- where: apps/playground/src/blits/flow.ts:96 (flowOf)
- scenario: Use the expression-backed `to` option supported by the Spring editor, with `s => [0, -60 * level("lift")(s)]` on an offset spring. The spring reads Lift, but its Flow node has no edge from Lift and the offset fold omits Lift. The callback feed pass only visits function-patch fields, while the compiler also binds signals for motion options.
- evidence: read
- severity: medium
- size: function
- cause: callback dependency analysis only handles function patches
- confidence: sure

## Wiring a wrapper around a live pointer radius freezes that radius
- where: apps/playground/src/blits/flowSignals.ts:235 (Builder.signal)
- scenario: With a Size level slider, use `(s, set) => gate(around(2 + level("size")()), 0.5)(s, set)` as a weight. The inner `around` is correctly withheld from wiring, but the enclosing `gate` gets a port. Wiring it to another voice makes `around` run at compilation, so changing Size changes the source voice's radius while the wired voice keeps the old radius.
- evidence: read
- severity: medium
- size: function
- cause: live constructor check only inspects the outer helper
- confidence: sure

## The color fold shows a smaller rest stack than the mix uses
- where: apps/playground/src/blits/flow.ts:172 (foldOf)
- scenario: Put five color-writing voices in a composition with the overlay color rule and open the color fold. The channel node reports the compiled five-layer rule, but its rest node shows the four-layer stack from the kit the panel passes in. The live mix's rest has 22 slots and the fold shows 18.
- evidence: read
- severity: low
- fix: apps/playground/src/app/FlowPanel.tsx, apps/playground/src/blits/compile.ts
- size: function
- cause: fold and compile build kits with different layer capacities
- confidence: sure

## The flow shows a start time the parent span ignores
- where: apps/playground/src/blits/params.ts:83 (clockParams)
- scenario: Import a composition with a finite keys voice under a span and its saved `start` set to 500. The loader accepts the value, and cueing removes it before the span places the child. Flow and Both still show `start 500 ms`, while Timing correctly leaves that time out.
- evidence: read
- severity: low
- size: function
- cause: start parameter only checks anchors
- confidence: sure

## The README reverses the displayed target and stagger steps
- where: apps/playground/src/blits/flowSignals.ts:75 (STEPS)
- scenario: Give a voice both a target predicate and a stagger delay. The graph draws target before stagger, as the flow regression test expects. The README tells readers to expect stagger before target.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: stale documented step order
- confidence: sure

## Files read

apps/playground/src/blits/both.ts
apps/playground/src/blits/flow.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 5 findings, files read: 4 -->
