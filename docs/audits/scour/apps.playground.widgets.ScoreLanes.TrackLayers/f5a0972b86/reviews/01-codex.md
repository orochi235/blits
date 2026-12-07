## Color gradients can omit the final sampled color
- where: apps/playground/src/widgets/ScoreLanes/track.ts:19 (stops)
- scenario: A track with 121 color samples at indices 0 through 120 keeps its endpoint, but one with 120 samples keeps only even indices through 118. In the latter case the gradient extends sample 118's color to the right edge and never shows the actual final color at sample 119.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: stride sampling skips the endpoint
- confidence: sure

## Weight fills bridge gaps and can cover the wrong part of the lane
- where: apps/playground/src/widgets/ScoreLanes/track.ts:67 (area)
- scenario: A weight trace with samples [1, 1, NaN, 1, 1] draws two upper subpaths, but only the second gets baseline edges. Its closing edge reaches back to the first sample, filling part of the gap, and the first run gets no area. Each finite run should close to the baseline at its own endpoints.
- evidence: read
- severity: low
- fix:
- size: function
- cause: one baseline closure for multiple subpaths
- confidence: sure

## Normalizing large finite channel values can create a gap
- where: apps/playground/src/widgets/ScoreLanes/track.ts:31 (spread)
- scenario: A numeric channel trace with values -1e308, 0, and 1e308 has finite samples, but the range overflows. The midpoint is drawn at the minimum, and the maximum becomes NaN and disappears. The samples should normalize to 0, 0.5, and 1.
- evidence: read
- severity: low
- fix:
- size: function
- cause: overflow subtracting opposite-sign extrema
- confidence: sure

## Played translucent colors are painted twice
- where: apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx:81 (TrackLayers)
- scenario: A color-only voice sampled at 50% alpha is painted at 45% layer opacity across the full track, then again at full layer opacity inside the played clip. The past portion composites to 61.25% alpha before other lane overlays, even though the full-strength sample itself is 50% alpha.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css
- size: design
- cause: overlapping full-width and played gradient layers
- confidence: sure

## The Groups story offers edits that do nothing
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:258 (GroupsHarness)
- scenario: In Groups, drag the unlocked settle member or adjust its passes. The score emits an edit, but the no-op handler discards it and the lane snaps back. The story should apply the edits it exposes or suppress those controls.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: interactive score wired to a no-op edit handler
- confidence: sure

## Editing a link removes dependencies on the clip's other edge
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:137 (Harness)
- scenario: In Arrangement, add a start link to drift, whose end already has two links. Adding the start link removes both end links. The edit should replace only the dependencies on the edited edge.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: link replacement matches the source clip but ignores the source edge
- confidence: sure

## The Controls story can put the playhead beyond the score
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:147 (Harness)
- scenario: Set playhead to 8000 while duration is 6000, or shorten duration below the current playhead. The played layer stops at the score end while the playhead line is positioned beyond the right edge. The displayed playhead should stay within the current duration in both Controls views.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: independent controls pass an unclamped playhead
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx
apps/playground/src/widgets/ScoreLanes/track.ts

<!-- done: 7 findings, files read: 3 -->
