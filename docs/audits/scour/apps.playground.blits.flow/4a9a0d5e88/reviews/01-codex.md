## A stagger result that throws during numeric conversion crashes the score and flow panels
- where: apps/playground/src/blits/clip.ts:21 (spreadOf)
- scenario: Set stagger to `() => Symbol()`. The expression call succeeds, then Number throws outside the expression fault wrapper during score rendering. Opening the flow panel hits the same throw in delaysOf. An invalid delay should be handled without crashing either panel.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stamps.ts
- size: function
- cause: unchecked coercion outside the fault boundary
- confidence: sure

## Recalculating a reverse-owned clip at a pass boundary retains its old partial pass
- where: apps/playground/src/blits/clip.ts:131 (placeFrom)
- scenario: A reverse-playing child initially starts partway through a pass, but its owner's start clips the child to exactly one pass. playOf omits into at that boundary and Object.assign leaves the original into in place. The score divides and labels the pass using that stale offset.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: optional field survives partial overwrite
- confidence: sure

## The score shows later subject starts for a reverse voice that starts them together
- where: apps/playground/src/blits/clip.ts:107 (clipOf)
- scenario: Play a 1000 ms voice at -1 with subject delays 0 and 100 ms. Both delays have already been reached at cue, so the engine gives both subjects the same origin. The score draws the second start 100 ms after the first.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: forward stagger timing reused for reverse playback
- confidence: sure

## A targeted score clip includes stagger delays for subjects the voice never reaches
- where: apps/playground/src/blits/clip.ts:91 (clipOf)
- scenario: On a grid, use target `s => s.col === 0` and stagger `s => s.col * 100`. Every reached subject has zero delay, but the score still shows a spread across all columns. The mix checks target before asking for a subject's delay.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stagger sampled over the full stage
- confidence: sure

## Valid expressions with trailing comments or redundant grouping are marked faulted
- where: apps/playground/src/blits/flow.ts:51 (parse)
- scenario: Use `level("gain") // slider` or `(level("gain"))` as a weight. Both compile and run, but parseExpressionAt reports the expression node's end before the comment or closing grouping delimiter. The diagram rejects the leftover text, marks the expression faulted, and omits the level connection.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: AST node end treated as end of parsed input
- confidence: sure

## A recognized signal call hides level dependencies inside its arguments
- where: apps/playground/src/blits/flow.ts:120 (Builder.signal)
- scenario: Use `lag(share(level("gain"), 0, 2), { riseMs: 100 })` as a weight. The lag node has no edge from gain, even though that level drives it. Signal discovery tests the argument's root once, renders an unrecognized argument as text, and stops traversing that subtree.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: dependency traversal stops at signal arguments
- confidence: sure

## The combined diagram loses flow parameters when a group gains children
- where: apps/playground/src/blits/both.ts:35 (bothOf)
- scenario: Give an owner a nondefault rate, then add a child. The flow node still shows the rate. The combined diagram discards the node and uses a timing box with no flow parameters, so the rate disappears from that view.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FlowDiagram/types.ts, apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: design
- cause: group-to-box conversion drops node metadata
- confidence: sure

## Group parameters omit authored marks
- where: apps/playground/src/blits/params.ts:113 (groupParams)
- scenario: Add a group mark named chorus at 300 ms through the group editor. The flow node's parameter summary omits it, although the same authored mark on a voice appears and the group summary promises every nondefault parameter.
- evidence: read
- severity: low
- fix:
- size: function
- cause: mark formatting used only for voices
- confidence: sure

## A span's fit summary hides an explicit overrun cap
- where: apps/playground/src/blits/params.ts:96 (spanParams)
- scenario: Compare two spans with overrun caps 1.1 and 2. The fit receives and uses each cap, but both parameter summaries show only overrun, leaving the flow unable to show the changed setting.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fit steps reduced to their kinds
- confidence: sure

## The mixer desk can report no color for an active subtract layer
- where: apps/playground/src/blits/desk.ts:84 (readoutOf)
- scenario: Play a red color voice under the subtract rule and inspect the color bus. Subtract has no CSS mode, so blendMode returns normal. The coverage check reads the first layer's blue component at index 4, sees zero, and reports none despite a live layer. The stack's layer count and opacity define whether it is active.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: blend stack interpreted as an ink pose
- confidence: sure

## A custom span fit returning undefined throws outside the expression fault handler
- where: apps/playground/src/blits/expr.ts:123 (compileFit)
- scenario: Enter a custom fit such as `(span, kids, plan) => { plan.allow + 100 }` and put children in a span tight enough to call it. The missing return produces undefined and the wrapper reports no fault. The next fit test or the engine's layout reads that undefined plan and throws. The editor should report the invalid result and use the incoming plan as it does for a thrown expression.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: custom fit return value left unchecked
- confidence: sure

## Files read

apps/playground/src/blits/both.ts
apps/playground/src/blits/clip.ts
apps/playground/src/blits/color.ts
apps/playground/src/blits/desk.ts
apps/playground/src/blits/expr.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/flow.ts
apps/playground/src/blits/params.ts
apps/playground/src/blits/stamps.ts

<!-- done: 11 findings, files read: 9 -->
