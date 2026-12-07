## Parenthesized working expressions appear faulted in the signal flow
- where: apps/playground/src/blits/flow.ts:54 (parse)
- scenario: Enter `(s => s.x)` as a weight. The expression compiler accepts it, but Acorn's default AST omits the outer parentheses from the root span, so the remaining closing parenthesis makes the flow mark the expression faulted. A trailing comment also causes the raw suffix check to reject working code.
- evidence: read
- severity: medium
- size: function
- cause: AST end offset treated as the end of the full expression
- confidence: sure

## Signal dependencies inside composite arguments disappear
- where: apps/playground/src/blits/flow.ts:122 (Builder.signal)
- scenario: Use a weight such as `lag((s, p) => level("drive")(s, p), { riseMs: 100 })`. The lag node treats the callback as label text and stops traversal at the lag call. The drive level never feeds the lag or appears among the weight's ancestors in the channel fold.
- evidence: read
- severity: medium
- size: function
- cause: dependency traversal stops at non-signal arguments
- confidence: sure

## A stagger result that throws on numeric conversion crashes both previews
- where: apps/playground/src/blits/clip.ts:21 (spreadOf)
- scenario: Enter `() => Symbol("delay")` as a stagger. The expression call succeeds, then `Number` throws outside the compiler's fault wrapper while building the score clip or flow delay stamp. A bad delay should be handled per subject so the preview can still render.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stamps.ts
- size: function
- cause: unguarded numeric coercion of an authored return value
- confidence: sure

## Score stagger shading uses the wrong time when a voice starts partway
- where: apps/playground/src/blits/clip.ts:105 (clipOf)
- scenario: Cue a forward voice at seek 200 ms and rate 1, with subjects staggered by 100 and 300 ms. One subject is ready at the cue and the other 100 ms later. The shaded band instead starts 100 ms after the cue and lasts 200 ms. For a backward voice the same formula also orders the delays as though elapsed time were increasing.
- evidence: read
- severity: medium
- size: function
- cause: raw stagger range divided by absolute rate without the clock origin or direction
- confidence: sure

## Ordered colors can show as absent with an active layer
- where: apps/playground/src/blits/desk.ts:84 (readoutOf)
- scenario: Select the subtract color rule and apply an opaque black layer. The stack has one live layer and `blendMode` returns its CSS fallback `normal`. The readout checks the first layer's blue component as if it were ink coverage, then displays “none” and omits the swatch. The stack can be resolved with the library's color conversion.
- evidence: read
- severity: medium
- size: function
- cause: CSS blend-mode fallback used to choose the color pose layout
- confidence: sure

## Empty ordered color stacks look active in the desk
- where: apps/playground/src/blits/desk.ts:82 (readoutOf)
- scenario: Select the overlay color rule and pick a subject excluded by every color voice. The folded rest is a stack with zero layers, yet the desk shows “overlay” with a transparent swatch in the value column. The bus should show “none” for a subject with no color.
- evidence: read
- severity: low
- size: function
- cause: blend-mode label returned before checking for active layers
- confidence: sure

## A plain role can be mistaken for a blend through its inherited property
- where: apps/playground/src/blits/flow.ts:228 (flowOf)
- scenario: Set a voice's role to `toString` while the composition has a blend for another role. The plain blend object yields its inherited `toString` function, so the flow treats that function as a blend expression and eventually calls the label formatter on undefined source code. The plain role should still render.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/blend.ts
- size: function
- cause: inherited properties included in expression lookup
- confidence: sure

## Error formatting can throw out of the expression fault handler
- where: apps/playground/src/blits/expr.ts:43 (message)
- scenario: Enter `() => { throw Object.create(null) }` as a stagger. The runtime wrapper catches the thrown value and increments the fault count, then String throws because the object has no primitive conversion method. The wrapper should still record a message and return the fallback.
- evidence: read
- severity: low
- size: function
- cause: unguarded conversion of arbitrary thrown values
- confidence: sure

## A fit callback with a missing return can abort span fitting
- where: apps/playground/src/blits/expr.ts:123 (compileFit)
- scenario: Enter a custom fit with a block body that calls `layout(span, kids, plan)` and forgets to return the result. For a span whose children exceed its budget, the compiled callback returns undefined and fit planning tries to read it as a plan. The editor's fault handling should preserve the incoming plan and report the invalid return.
- evidence: read
- severity: medium
- size: function
- cause: fit compiler guards exceptions but passes invalid results through
- confidence: sure

## Named group marks are omitted from the signal flow
- where: apps/playground/src/blits/params.ts:113 (groupParams)
- scenario: Add a custom mark at 250 ms to an owner. The compiler copies it into the owner spec and the flow lists comparable voice marks, but the owner's parameter list contains no row for the mark.
- evidence: read
- severity: low
- size: line
- cause: named mark rows emitted only for voices
- confidence: sure

## A backward voice sought beyond its end is drawn too early
- where: apps/playground/src/blits/clip.ts:54 (playOf)
- scenario: Cue a 500 ms one-pass voice at rate −1 with seek 700 ms and no freeze. Blits initially reads time 700, hides the voice until it reaches 500 at score time 200, and reaches the start at score time 700. The score clamps the seek to 500 and draws playback from score time 0 through 500.
- evidence: read
- severity: medium
- size: function
- cause: a seek beyond the last pass is clamped without accounting for the entry delay
- confidence: sure

## Adding a child removes an owner's parameters from the combined diagram
- where: apps/playground/src/blits/both.ts:35 (bothOf)
- scenario: Give an owner a numeric weight of 0.5 and rate of 2. The combined diagram shows both parameters while the owner is empty. Add a child and the owner becomes a timing box, which retains its label but drops both parameters. The exact same owner settings continue to control its children.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FlowDiagram/types.ts, apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: design
- cause: boxed groups replace the signal-flow node without carrying its details
- confidence: sure

## A blend strip lists the member's discarded numeric weight
- where: apps/playground/src/blits/params.ts:101 (voiceParams)
- scenario: Set a voice's weight to 0.2, then put it in a role with a blend signal. The cue path discards that weight and the flow draws the blend signal as the weight input, but the flow card and desk strip still list “weight 0.2” as an active parameter. An expression weight is already omitted in the same situation.
- evidence: read
- severity: medium
- size: line
- cause: shared clock parameters include numeric weight even for a blended member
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

<!-- done: 13 findings, files read: 9 -->
