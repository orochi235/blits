## Signal dependencies disappear from expression bodies
- where: apps/playground/src/blits/flow.ts:146 (Builder.inputs)
- scenario: A weight of `() => level("drive")()` reads drive at runtime, but its expression node has no incoming level edge. The unbraced else binds to the inner isAst test, so singular AST children such as an arrow body and a call's callee are never visited.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: dangling else in AST traversal
- confidence: sure

## Parenthesized expressions appear faulted in the flow
- where: apps/playground/src/blits/flow.ts:51 (parse)
- scenario: A weight of `(() => 0.5)` compiles and plays. Acorn's default AST ends at the inner arrow rather than the enclosing close parenthesis, so the trailing-text check rejects it and the diagram marks it faulted.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: AST span used as full-source parse boundary
- confidence: sure

## A noncoercible stagger result crashes score and flow derivation
- where: apps/playground/src/blits/clip.ts:21 (spreadOf)
- scenario: Enter `() => Symbol()` as a stagger. The compiled callback returns normally, then Number throws outside its fault handler while the score computes its spread. Opening the flow's stagger heatmap reaches the same failure in delaysOf. An invalid delay should be handled per subject.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stamps.ts
- size: function
- cause: result conversion outside callback containment
- confidence: sure

## Group parameters and compile faults vanish in the combined view
- where: apps/playground/src/blits/both.ts:35 (bothOf)
- scenario: Open Both for an owner with a child and a 400 ms fade. Its flow node carries the fade parameters, but bothOf removes the node and returns the timing box unchanged. The fade disappears from the combined view. The same loss hides a boxed group's flow-side compile fault when the timing graph was built without the fault set.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FlowDiagram/types.ts
- size: design
- cause: replacing group nodes without transferring their metadata
- confidence: sure

## A valid custom fit can return no plan and break span fitting
- where: apps/playground/src/blits/expr.ts:123 (compileFit)
- scenario: Give an overfull span a code fit of `() => undefined`. The editor accepts the function, it returns without throwing, and undefined goes into the engine's fit checks, which require a FitPlan. The playground should reject the invalid result or keep the incoming plan and report a fault.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: custom fit return value is unchecked
- confidence: sure

## Seeking before the first pass shortens the score clip
- where: apps/playground/src/blits/clip.ts:59 (playOf)
- scenario: Cue a forward 1000 ms patch at rate 1 with seek −200 and one pass. Blits initializes the clock at −200 and reaches the end 1200 ms after cue. The score clamps that seek to 0 and draws a 1000 ms clip, also placing each hit 200 ms early.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: design
- cause: pre-pass clock time discarded
- confidence: sure

## A reverse seek past the last pass drops the lead-in time
- where: apps/playground/src/blits/clip.ts:55 (playOf)
- scenario: Cue a one-pass 1000 ms patch at rate −1 and seek 1200. The runtime clock takes 1200 ms to reach zero and starts 200 ms beyond the last pass. The score clamps the initial position to 1000 and ends the clip 200 ms early.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: reverse cue seek clamped to the natural endpoint
- confidence: sure

## The score omits freeze inherited from an owner
- where: apps/playground/src/blits/clip.ts:90 (clipOf)
- scenario: Put a keyframe voice with no freeze override in an owner with freeze both. The engine inherits both freeze flags, but the voice's clip has neither hatch, so its score representation omits the holds it actually plays.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts
- size: function
- cause: freeze resolved from the local spec only
- confidence: sure

## Score clips can continue past an explicitly placed end
- where: apps/playground/src/blits/clip.ts:135 (placeFrom)
- scenario: Give a 1000 ms voice a placed end 400 ms after its start. The score reads the start and receives the resolved end but only uses the end to detect zero-length clips. It still draws the full pass, and its notches can show hits after the voice is gone.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: resolved voice end omitted from clip extent
- confidence: sure

## The desk can report no color for a live stacked blend
- where: apps/playground/src/blits/desk.ts:84 (readoutOf)
- scenario: Write an opaque red layer under a stacked mode without a CSS equivalent, such as hardMix. blendMode returns normal for that mode, so the desk reads index 4 as coverage. In a stack it is the first layer's blue component, zero for red, and the bus displays none despite the live layer.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: stacked color misclassified as an ordinary ink pose
- confidence: sure

## Wrapping a signal as an operator argument hides its upstream inputs
- where: apps/playground/src/blits/flow.ts:119 (Builder.signal)
- scenario: Use `slew(share(level("mix"), 0, 2), { riseMs: 150 })` for weight. Flow creates a slew node but treats its share argument as label text because share is outside OPS. It stops traversal at slew, so the mix level never connects to the signal despite driving it.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: recognized outer call interrupts dependency discovery in its arguments
- confidence: sure

## A reverse infinite clip cannot be changed to a finite loop from the score
- where: apps/playground/src/blits/clip.ts:54 (playOf)
- scenario: Set a 1000 ms keyframe voice to rate −1 and an infinite loop. The score correctly makes its end open, but also sets its pass duration to zero and never supplies finite snap stops. ScoreLanes disables the right-edge edit for zero-duration passes, so the documented right-edge action cannot make it play a finite loop.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: open reverse playback represented as having no period
- confidence: sure

## Pointer-driven staggers lose their delays in score and flow previews
- where: apps/playground/src/blits/clip.ts:17 (spreadOf)
- scenario: Use `(() => { const proximity = around(3); return s => 100 * proximity(s); })()` as a stagger on a dot grid. The player compiles it with a plotted mix and produces delays near the centered pointer. The score uses a scope with no around and shows no spread. The Flow heatmap uses the same incomplete scope and shows no grid.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts, apps/playground/src/blits/stamps.ts
- size: design
- cause: preview expressions compiled without the player's spatial scope
- confidence: sure

## Flow labels hide nondefault overrun limits
- where: apps/playground/src/blits/params.ts:96 (spanParams)
- scenario: Compare otherwise identical spans with overrun caps of 25 ms and 200 ms. The fits allow different amounts of overflow and can produce different layouts, but both parameter readouts say only fit overrun. The span parameter summary promises the nondefault settings.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: fit summary prints the step kind and discards its options
- confidence: sure

## Group marks are omitted from the Flow parameter summary
- where: apps/playground/src/blits/params.ts:113 (groupParams)
- scenario: Add a custom mark such as `{ "peak": 400 }` to an owner. It gets passed to the engine and can anchor another item, but the group Flow node omits it. The voice parameter summary displays the same supported mark when set on a voice.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: custom mark formatting only called for voices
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

<!-- done: 15 findings, files read: 9 -->
