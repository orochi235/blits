## Parenthesized expressions are marked as faulty in signal flow
- where: apps/playground/src/blits/flow.ts:53 (parse)
- scenario: Set weight to `(level("gain"))` or leave a trailing comment after `level("gain")`. The expression compiler accepts it, but Acorn's expression node ends before the closing parenthesis or comment, so the diagram marks the node faulty and drops the connection to gain.
- evidence: read
- severity: medium
- size: function
- cause: raw suffix check after parsing an expression node
- confidence: sure

## Signal calls nested inside operator arguments lose their dependencies
- where: apps/playground/src/blits/flow.ts:119 (Builder.signal)
- scenario: Set weight to `lag(share(level("gain"), 0, 2), { riseMs: 100 })`. The graph creates a lag node but leaves gain disconnected because it treats the entire share argument as label text. The gain level should feed the lag through the wrapped signal.
- evidence: read
- severity: medium
- size: function
- cause: recognized operators stop recursion at unrecognized argument nodes
- confidence: sure

## Moving a reverse-parent clip to a pass boundary can retain its old pass offset
- where: apps/playground/src/blits/clip.ts:131 (placeFrom)
- scenario: A backward-clock clip starts partway through a pass because it has a nonzero seek. Placement under a backward owner recalculates its entry so the new seek is exactly a pass boundary. The new play data omits `into`, leaving the previous offset on the clip and shifting its pass divisions.
- evidence: read
- severity: low
- size: line
- cause: partial assignment of optional pass offset
- confidence: sure

## Unconvertible stagger results can crash the score and flow panels
- where: apps/playground/src/blits/stamps.ts:48 (delaysOf)
- scenario: A user enters a stagger such as `() => Symbol()`. The call itself succeeds inside the protected expression wrapper, but the two preview paths cast its result with `Number` outside that wrapper and throw during rendering instead of treating the result as invalid.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stamps.ts, apps/playground/src/blits/clip.ts
- size: function
- cause: coercion outside expression fault handling
- confidence: sure

## Rewiring a nested operator can copy references to out-of-scope variables
- where: apps/playground/src/blits/flow.ts:129 (Builder.signal)
- scenario: A weight expression creates a local alias with `(() => { const gain = level("gain"); return lag(gain, { riseMs: 100 }); })()`. In Both, wiring its lag output to a second voice copies only `lag(gain, { riseMs: 100 })`. The resulting weight fails to compile because the local binding was left behind. The extracted node should only offer a usable wiring source.
- evidence: read
- severity: medium
- size: design
- cause: subexpression source saved without its lexical scope
- confidence: sure

## Code fit steps can crash the fitter by returning an invalid plan
- where: apps/playground/src/blits/expr.ts:123 (compileFit)
- scenario: Enter `() => undefined` as a code fit step in a span whose children cannot fit with their current hints. The function returns successfully, so the error fallback does not run. The fit pipeline then gives `undefined` to layout, which reads plan fields and throws. A bad result should be surfaced as a fit fault and preserve the prior plan.
- evidence: read
- severity: medium
- size: function
- cause: unchecked return value at custom fit boundary
- confidence: sure

## A negative forward seek makes the score show a pass before it starts playing
- where: apps/playground/src/blits/clip.ts:59 (playOf)
- scenario: Cue a 1,000 ms keyframe patch at rate 1 with seek −250 and no freeze. The voice starts at elapsed −250, so it shows no pose until 250 ms after cue and finishes the pass at 1,250 ms. The score clamps the seek to zero and immediately draws the pass, ending it at 1,000 ms.
- evidence: read
- severity: medium
- size: function
- cause: clamping a preroll seek without moving the clip entry
- confidence: sure

## A backward seek past the last pass draws the pass too early
- where: apps/playground/src/blits/clip.ts:55 (playOf)
- scenario: Cue a 1,000 ms patch at rate −1 with one pass, seek 1,250 and no freeze. The engine starts above the last pass and enters it after 250 ms. The score clamps the seek to 1,000 and draws the pass from cue time, so both ends of the bar are 250 ms early.
- evidence: read
- severity: medium
- size: function
- cause: clamping seek without accounting for time to reenter the pass
- confidence: sure

## A backward endless clip shows staggered starts even though all subjects start together
- where: apps/playground/src/blits/clip.ts:103 (clipOf)
- scenario: Give a fixed-period patch an endless loop, rate −1, and stagger `s => s.col * 30`. The engine starts every subject together for a backward voice with no first pass, but the score draws a stagger band extending after cue time.
- evidence: read
- severity: low
- size: function
- cause: unconditional stagger spread for a beginless voice
- confidence: sure

## A blended strip shows a member weight that the mix discards
- where: apps/playground/src/blits/params.ts:103 (voiceParams)
- scenario: Set a voice's numeric weight to 0.25 and then put it in a blend. The mixer desk still lists weight 0.25 alongside the blend role, although the cue path discards the member's weight and uses its share of the blend signal.
- evidence: read
- severity: low
- size: line
- cause: blend-aware role annotation with unconditional member weight
- confidence: sure

## Group parameter summaries omit named marks
- where: apps/playground/src/blits/params.ts:114 (groupParams)
- scenario: Add a named mark to an owner or span. The cue path registers it and anchors can wait for it, but the group's flow summary silently omits it while showing the same field on voices.
- evidence: read
- severity: low
- size: line
- cause: mark parameters emitted only for voices
- confidence: sure

## Fit summaries hide a configured overrun cap
- where: apps/playground/src/blits/params.ts:96 (spanParams)
- scenario: Configure an overrun step capped at 1.25 times the span budget. The summary reads exactly like an uncapped overrun even though the fitter gives the two different allowances.
- evidence: read
- severity: low
- size: line
- cause: fit summary serializes step kind without step options
- confidence: sure

## The color bus reports an active ordered blend as empty
- where: apps/playground/src/blits/desk.ts:83 (readoutOf)
- scenario: Use Hard Mix and play an opaque red voice. The folded stack has a populated layer and full alpha, but Hard Mix returns the CSS fallback mode `normal`. The desk interprets stack index 4, the blue component of the first layer, as coverage. Red has zero blue, so the bus says “none” and drops the swatch.
- evidence: read
- severity: medium
- size: function
- cause: testing an ordered blend stack as an ink pose
- confidence: sure

## A blend expression can overwrite another voice's signal flow
- where: apps/playground/src/blits/flow.ts:242 (flowOf)
- scenario: Load a composition with an unblended voice whose id is `blend:cross`, and a different voice in blend role `cross`. Give each a different weight expression such as `() => 0.25` and `() => 0.75`. Both become `expr:blend:cross:weight`, so both steps get the same displayed expression, and the saved source for rewiring is the last one processed.
- evidence: read
- severity: low
- size: function
- cause: synthetic blend paths share the voice id namespace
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

<!-- done: 14 findings, files read: 9 -->
