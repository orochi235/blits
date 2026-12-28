## Patch's moving trails bypass the engine's sampled motion
- where: site/src/explainers/Patch.tsx:201 (trailOf)
- scenario: Play the Patch explainer and the ghosts move every paint by subtracting hand-computed offsets from the current handle time and evaluating raw patches. With the default boomerang playback the mix reverses over its tape but the handles retain positive rates, so the visible trail still samples toward earlier times instead of trailing the reverse motion. CLAUDE.md requires demo motion to come from the engine, and the trail should reflect the direction and samples that actually played.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: synthetic frame-loop trail uses voice rate as playback direction
- confidence: sure

## The easing marker disagrees with the plotted jump-start curve
- where: site/src/explainers/Patch.tsx:360 (Patch)
- scenario: Set Curve to steps, Jump to start, and scrub to the beginning. For four steps the curve begins at 0.25 but the marker in “The easing” is drawn at 0. The exact keyframe value belongs on the keys plot, while the easing marker should show the easing function at its marked input.
- evidence: read
- severity: low
- fix:
- size: line
- cause: easing endpoints overridden with identity values
- confidence: sure

## Voice requests that a tape-recorded fade run again on replay
- where: site/src/explainers/Voice.tsx:83 (scene)
- scenario: Play past the default 4.5 s fade, scrub back before it, and play forward across it. The handle records fade on the input tape, but the event's replays flag makes Player.due dispatch it again across an already played interval, adding a host write over a replayed action. The fade should come from the tape on an existing branch, with the event dispatched when playing a new branch.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: recorded action marked as unrecorded
- confidence: sure

## Home's tinted swatches disappear before snapping to their untinted color
- where: site/src/explainers/Home.tsx:110 (Home)
- scenario: Leave Tint on and switch focus away while the explainer is playing. The settle scales ink coverage down continuously. While coverage is positive the swatch draws only the translucent tint over the canvas background, so it almost disappears. At zero coverage the swatch suddenly draws in ink.soft. Partial coverage should reveal the same swatch color that is visible at zero coverage.
- evidence: read
- severity: low
- fix:
- size: function
- cause: base fill only drawn at zero coverage
- confidence: sure

## Role's Multiply comparison plots its live markers outside the chart during settle
- where: site/src/explainers/Role.tsx:180 (Role)
- scenario: With the default Multiply and gain 0.06, switch focus away while playing. The static curves peak at 0.2809 and make the ceiling about 0.337, but the settled gain moves both live markers toward Multiply's rest of 1. The unconditional marker draws then run above the chart into the lamps or off the canvas, and the lamp scale saturates before rest. Scale or indicate settled values within the chart bounds.
- evidence: read
- severity: low
- fix:
- size: function
- cause: chart extent excludes values produced by settle
- confidence: sure

## Voice rewrites the most recent historical weight while settling
- where: site/src/explainers/Voice.tsx:129 (Voice)
- scenario: Switch focus away while the first dot is at full weight. No play time elapses, but as the stage settles, the graph substitutes the current faded weight for the final historical sample at its old timestamp. It draws a steep drop within the already recorded run that disappears when focus returns. The trace should continue to show the recorded weights at their recorded times.
- evidence: read
- severity: low
- fix:
- size: line
- cause: display settle substituted for a recorded sample
- confidence: sure

## Role's caption promises a Multiply flare or Max dip at gains where the curves coincide
- where: site/src/explainers/Role.tsx:118 (Role)
- scenario: Set Gain each voice writes to 1 with Multiply. Both plotted curves are constant at 1 but the caption still says the stacked voices flare. Set gain to 0 with Max and both curves are constant at 0 while the caption says the stacked voices dip. The caption should agree with the selected setup or qualify when those effects occur.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unconditional description of gain-dependent behavior
- confidence: sure

## Files read

site/src/explainers/Home.tsx
site/src/explainers/Patch.tsx
site/src/explainers/Role.tsx
site/src/explainers/Voice.tsx
site/src/explainers/hues.ts

<!-- done: 7 findings, files read: 5 -->
