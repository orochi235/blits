## Motion option signals are missing from the channel fold
- where: apps/playground/src/blits/flow.ts:96 (flowOf)
- scenario: Set a spring writing glow to use `to: { code: 's => level("amount")(s)' }`. The compiler binds the level in the per-subject endpoint, but the flow only extracts dependencies from function patches. The glow fold omits the level that supplies the endpoint.
- evidence: read
- severity: medium
- size: function
- cause: patch dependency analysis only handles fn patches
- confidence: sure

## The color fold shows the wrong rest when an ordered blend has more than four voices
- where: apps/playground/src/blits/flow.ts:172 (foldOf)
- scenario: In a five-voice composition using color overlay, click the color channel. The fold reads the rest from the panel's four-layer kit and displays an 18-element stack. The mix is compiled with a five-layer kit and folds from a 22-element stack. The channel node and its fold can therefore describe different capacities in the same view.
- evidence: read
- severity: low
- fix: apps/playground/src/app/FlowPanel.tsx, apps/playground/src/blits/compile.ts
- size: function
- cause: the fold rebuilds the kit with default layer capacity
- confidence: sure

## A reusable signal loses its wiring port when it uses the browser console
- where: apps/playground/src/blits/flowSignals.ts:241 (Builder.signal)
- scenario: Add logging while debugging a weight, for example `gate(s => { console.debug(s.index); return 1; }, 0.5)`. The expression compiles and the gate appears in Both, but the gate has no source port. Its source can be pasted directly as another voice's weight because the browser provides the same console binding there.
- evidence: read
- severity: low
- size: line
- cause: the global binding allowlist omits console
- confidence: sure

## Clipping a label can change the last visible character
- where: apps/playground/src/blits/params.ts:22 (clipLabel)
- scenario: A tag label starts with `The tag name includes ` followed by decomposed `e\u0301` and more text. The prefix is 22 code points, so clipping to the default width of 24 keeps the base e at position 23 and drops its accent. The label shows a different letter where the whole accented character would fit.
- evidence: read
- severity: low
- size: function
- cause: clipping counts code points instead of grapheme clusters
- confidence: sure

## Files read

apps/playground/src/blits/both.ts
apps/playground/src/blits/flow.ts
apps/playground/src/blits/flowSignals.ts
apps/playground/src/blits/params.ts

<!-- done: 4 findings, files read: 4 -->
