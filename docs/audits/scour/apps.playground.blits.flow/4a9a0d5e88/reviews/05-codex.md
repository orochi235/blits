## Wrapping a valid expression in parentheses marks its flow node as faulted
- where: apps/playground/src/blits/flow.ts:51 (parse)
- scenario: Enter `(level("drive"))` as a weight. The runtime compiler accepts it, but Acorn's expression node ends before the outer closing parenthesis. Flow rejects the remaining text, shows a fault and drops the connection to the drive level. A trailing comment after a valid expression also triggers this rejection.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: treating AST node boundaries as the full consumed source
- confidence: sure

## Composed inputs inside signal arguments disappear from the flow
- where: apps/playground/src/blits/flow.ts:119 (Builder.signal)
- scenario: Use `gate((s, set) => level("drive")(s, set), 0.5)` as a weight. The arrow reads the drive level, but the graph treats the entire arrow as caption text. The walker stops at the gate node, so no dependency edge connects drive to the gate or its voice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only inspecting direct signal arguments
- confidence: sure

## A stagger result can throw outside the expression fault handler
- where: apps/playground/src/blits/clip.ts:21 (spreadOf)
- scenario: Enter `() => Symbol()` as a stagger. Evaluating the function itself succeeds, but converting the result throws in the score and in the flow's delay stamp. The preview should handle the invalid result without throwing.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stamps.ts
- size: function
- cause: coercing unchecked expression results outside the guarded call
- confidence: sure

## A placed end or out anchor can cut playback without shortening the score clip
- where: apps/playground/src/blits/clip.ts:120 (placeFrom)
- scenario: Give a 1000 ms voice a fixed out anchor at 500 ms and zero fade. Blits places its out and end at 500 ms. The score still draws the natural 1000 ms clip because it reads the placed start and only uses the end to test for a skipped child.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: ignoring placed end and out marks when calculating the visible extent
- confidence: sure

## A reverse owner's child seek moves the score's pass dividers off their actual times
- where: apps/playground/src/blits/clip.ts:131 (placeFrom)
- scenario: Give a forward child two 1000 ms passes and a 250 ms seek inside a reverse owner with room for both passes. It plays backward from child time 2000 to 250. The score finds the 1750 ms interval, but uses 1750 as the starting child time as well, placing the first divider 750 ms after entry instead of 1000 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: treating the traversed distance as the absolute child phase
- confidence: sure

## A valid pointer-driven stagger has no preview in Flow or Score
- where: apps/playground/src/blits/stamps.ts:44 (delaysOf)
- scenario: Use `(() => { const near = around(4); return s => near(s) * 100; })()` for stagger. The player compiles with its mix's pointer signal and subjects receive varying delays. Flow's compile lacks `around` and drops the stamp, while Score's equivalent failure is silently shown as zero spread.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/blits/score.ts, apps/playground/src/app/FlowPanel.tsx
- size: design
- cause: recreating stagger expressions without all of the player's scope
- confidence: sure

## The mixer desk can label an active ordered color blend as empty
- where: apps/playground/src/blits/desk.ts:84 (readoutOf)
- scenario: Set the color rule to subtract and sample an active pure red layer. The rule has no CSS mode, so blendMode returns normal. For an ordered pose, index 4 is the first layer's blue component, so the desk prints none even when that layer has positive coverage.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: interpreting the ordered stack representation as an ink pose
- confidence: sure

## A fit expression with a missing return passes compilation and fails during layout
- where: apps/playground/src/blits/expr.ts:123 (compileFit)
- scenario: Edit a span's custom fit to `(span, kids, plan) => {}` and give it children that need fitting. Compilation accepts the function and its call returns undefined successfully. The pipe or the span's final layout reads fields from undefined outside the fault wrapper, so this fails the layout instead of recording a fit fault and using the incoming plan.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only guarding exceptions, without checking the returned fit plan
- confidence: sure

## The flow and desk display a blend member's discarded numeric weight
- where: apps/playground/src/blits/params.ts:103 (voiceParams)
- scenario: Give a voice weight 0, then blend its role with a signal that makes that voice audible. The mixer deliberately replaces the member's weight with its share of the blend. Flow and Desk still show weight 0 as an active parameter, alongside the blend.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: including the regular clock weight for blended voices
- confidence: sure

## The group parameter list omits named marks used by anchors
- where: apps/playground/src/blits/params.ts:113 (groupParams)
- scenario: Add a named mark at 250 ms to an owner and anchor a voice to it. Timing shows the named dependency, but Flow's owner has no row showing the mark and its offset, even though it reports that parameter for voice marks.
- evidence: read
- severity: low
- fix:
- size: function
- cause: collecting named marks only from voices
- confidence: sure

## Fit summaries hide custom overrun limits
- where: apps/playground/src/blits/params.ts:96 (spanParams)
- scenario: Compare two spans with overrun caps 1.1 and 2. Their limits permit different end times, but their Flow parameter rows both say only overrun.
- evidence: read
- severity: low
- fix:
- size: line
- cause: formatting the fit kind alone
- confidence: sure

## A forward clip cued before its first pass ends too early on the score
- where: apps/playground/src/blits/clip.ts:59 (playOf)
- scenario: Cue a 1000 ms patch at rate 1 with seek −250 ms and a hit at patch time 100 ms. Blits waits 250 ms to reach phase zero and reaches the hit 350 ms after cue start. The score clamps the seek to zero and draws the hit at 100 ms and the right edge at 1000 ms, 250 ms early.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts, apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: design
- cause: collapsing negative starting elapsed to zero
- confidence: sure

## Reverse endless loops lose all pass dividers
- where: apps/playground/src/blits/clip.ts:54 (playOf)
- scenario: Set a 500 ms wave to loop forever at rate −1. It still completes a reverse pass every 500 ms, but its clip gets pass length zero so the score has no pass dividers. A forward endless loop keeps its dividers.
- evidence: read
- severity: low
- fix:
- size: line
- cause: representing unbounded play with an unknown pass length
- confidence: sure

## A function patch's step callback is absent from the flow and desk parameters
- where: apps/playground/src/blits/params.ts:33 (patchParams)
- scenario: Define a stateful function patch whose `step` increments an accumulator used by `at`. The parameters describe its state initializer but show no step. Two patches whose accumulators evolve differently can have identical parameters despite the callback being defined explicitly.
- evidence: read
- severity: low
- fix:
- size: line
- cause: including state source without the step source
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
