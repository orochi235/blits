## Changing one link endpoint erases dependencies on the clip's other endpoint
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:137 (Harness)
- scenario: In Arrangement, Alt-drag the wave body onto another clip to add a start link, then Alt-drag the wave end handle onto a clip to add an end link. The second edit removes the start link too. Each edit should replace only the dependencies of its source edge.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: link replacement matches only the source clip ID
- confidence: sure

## Recreating a group through its former target pulls old members into the new group
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:105 (apply)
- scenario: Group wave with spin, have spin leave that group, then group drift with spin. Wave is still assigned to the old group and is pulled into the new grouping, although the last edit named only drift and spin.
- evidence: read
- severity: low
- fix:
- size: function
- cause: new group IDs reuse the target clip ID even when that ID still names a group
- confidence: sure

## Controls can move the playhead outside the visible score
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:147 (Harness)
- scenario: Set the playhead control to 8000 ms and keep the default 6000 ms duration, or shorten duration below the current playhead. Both harnesses pass the out-of-range time through. The line falls outside the visible score and the ruler reports a current value greater than its maximum. The visible playhead should stay within the score's duration.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: independent controls feed an unclamped playhead to both score harnesses
- confidence: sure

## Group story advertises clip edits that disappear on release
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:258 (GroupsHarness)
- scenario: Drag the unlocked settle clip to a new start in Groups. The widget previews the move while held, then the clip returns to its original start on release because the story discards the edit. The story should apply available edits or keep the editing affordances disabled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: editable clips wired to a no-op edit handler
- confidence: sure

## Played color samples accumulate opacity from two copies of the same gradient
- where: apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx:81 (TrackLayers)
- scenario: Give a color-only track a constant color with alpha 0.5 and scrub past it. The full-strength copy is rendered over the 45%-strength copy, producing a combined sample alpha of 0.6125 in the played region. The played region should show the sampled color at its original alpha.
- evidence: read
- severity: low
- fix:
- size: function
- cause: overlapping played and ahead gradients
- confidence: sure

## Gradient sampling can discard the final recorded color
- where: apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)
- scenario: Supply 240 samples over a run with a color transition at the end. The stride is four, so the final emitted color is sample 236 and SVG extends it to the end. Sample 239's final color is never displayed, even when it differs from the previous samples.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fixed-stride sampling omits the last index
- confidence: sure

## Isolated valid channel samples disappear from the curve
- where: apps/playground/src/widgets/ScoreLanes/track.ts:50 (curve)
- scenario: A channel has values [NaN, 2, NaN, 5, 6] because some probes left it blank. The finite sample at index 1 becomes a move command with no following segment, so SVG draws nothing at that sample. The channel should show the isolated measurement while leaving the surrounding gaps open.
- evidence: read
- severity: low
- fix:
- size: function
- cause: finite runs of length one contain only a move command
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx
apps/playground/src/widgets/ScoreLanes/track.ts

<!-- done: 7 findings, files read: 3 -->
