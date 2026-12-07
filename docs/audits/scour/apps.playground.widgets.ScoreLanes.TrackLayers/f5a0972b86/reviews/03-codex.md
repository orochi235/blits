## Gradient sampling can discard the final color
- where: apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)
- scenario: A 242-sample track has a distinct color at index 241, at the end of the run → the stride is four and the last emitted stop is index 240, so SVG extends the previous color to the end instead of showing the final sample.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: stride sampling does not retain the endpoint
- confidence: sure

## A weight gap breaks the area fill around valid samples
- where: apps/playground/src/widgets/ScoreLanes/track.ts:67 (area)
- scenario: Weights of [1, 1, NaN, 1, 1] at five distinct times → curve emits two subpaths, but area only adds baseline segments to the last one and closes it using the full series start. The first run collapses and the last fill extends across the gap. Each valid run should fill down to its own baseline.
- evidence: read
- severity: low
- fix:
- size: function
- cause: one area closure for multiple curve subpaths
- confidence: sure

## Dense tracks can throw during normalization
- where: apps/playground/src/widgets/ScoreLanes/track.ts:28 (spread)
- scenario: Pass a dense imported channel with one million finite samples to TrackLayers → spreading the samples into Math.min exceeds the JavaScript engine's argument limit and aborts rendering instead of normalizing the channel.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded function argument expansion
- confidence: sure

## Translucent colors are drawn twice behind the playhead
- where: apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx:81 (TrackLayers)
- scenario: A color-only track has a half-transparent sample in the played region → the played gradient draws at its sampled alpha over the same gradient from the full-width ahead layer. The result is more opaque than the sampled color. Only the played rendering should contribute there.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx, apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: design
- cause: overlapping played and ahead layers
- confidence: sure

## Linking one clip edge deletes dependencies on its other edge
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:137 (Harness)
- scenario: In Arrangement, Alt-drag spin's end handle onto another clip → the new end link removes spin's existing start link to wave. Changing the end dependency should preserve the start dependency.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: link replacement keyed by clip instead of by clip edge
- confidence: sure

## Grouping with an ungrouped clip can revive its old group
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:105 (apply)
- scenario: Group wave with spin, use Leave group on spin, then group drift with spin → wave is still assigned g-spin, so the last edit also groups wave with drift and spin. Only the two clips chosen in the last edit should be grouped together.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: newly created group IDs reuse a target-derived key
- confidence: sure

## The Groups story offers edits it discards
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:258 (GroupsHarness)
- scenario: Select the unlocked settle clip and nudge its start or choose a hatch option → ScoreLanes emits an edit that the harness discards, so the enabled interaction has no effect.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: interactive controls wired to a no-op edit handler
- confidence: sure

## Controls can put the playhead beyond the end of the score
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:284 (Controls)
- scenario: Set duration to 1000 ms while the playhead control is at its default 1300 ms → the harness passes 1300 to the score, so the playhead lies outside the time axis and the ruler's slider value exceeds its maximum. The playhead should stay within the chosen duration.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: independently ranged duration and playhead with no clamping
- confidence: sure

## Story scrubbing changes local time without seeking a blits mix
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:149 (Harness)
- scenario: Scrub Arrangement or Groups → the harness moves the marker by writing a React-owned timestamp, and there is no mix whose position the debug panel can inspect or seek. CLAUDE.md requires demo scrubbing to go through a blits seek.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the story owns the playhead time
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx
apps/playground/src/widgets/ScoreLanes/track.ts
<!-- done: 9 findings, files read: 3 -->
