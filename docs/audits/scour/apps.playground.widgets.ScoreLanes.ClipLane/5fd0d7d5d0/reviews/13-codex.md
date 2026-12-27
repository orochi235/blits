## An empty clip still exposes controls for its invisible pass
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:18 (ClipHandles)
- scenario: The playground's clipOf sets empty when a staggered voice has no visible subject. For an in-view empty clip with no lead, shownEnd equals start, so the visibility guard lets it through. Tab reaches the fade handles and, if the voice has editable passes, the pass slider at the cue even though there is no pass polygon or bar to edit. The label should be the selection target on a lane with no visible pass.
- evidence: read
- severity: medium
- size: line
- cause: handle visibility ignores empty
- confidence: sure

## Group links can target an open header's fabricated right edge
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:131 (useGesture)
- scenario: Drag a link from another lane and release in the right half of a group header with end Infinity. barOf clips the open bar to the viewport, and onUp emits a link to the group's end based on that artificial boundary. Starting an Alt-drag in the same half correctly chooses the start because the header has no finite end. Target picking should likewise use the start for an open header.
- evidence: read
- severity: medium
- size: line
- cause: drop picking treats the viewport boundary as a finite end
- confidence: sure

## An unplaced custom mark can resolve to an Object prototype property
- where: apps/playground/src/widgets/ScoreLanes/link.ts:20 (markAt)
- scenario: Point a display link at a custom mark named constructor on a lane whose built-in start is known but whose custom mark has no placed time yet. The inner lookup misses and the built-in record supplies Object.prototype.constructor as if it were a time. ScoreLanes scales that function to NaN and renders an invalid connector instead of omitting the unresolved endpoint.
- evidence: read
- severity: low
- size: line
- cause: built-in record lookup accepts inherited properties
- confidence: sure

## The Arrangement story offers hatch edits for its motion clip
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:74 (CLIPS)
- scenario: Select drift · motion in Arrangement and choose Hatch before. The menu offers the action and the fixture draws the hatch because the drift fixture omits canHatch. Motion clips in the playground cannot freeze outside their passes and the real clip builder sets canHatch to false, so this widget fixture exposes an edit users cannot make on the clip type it depicts.
- evidence: read
- severity: low
- size: line
- cause: fixture omits the motion clip's hatch capability flag
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx
apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/gesture.ts
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/link.ts
apps/playground/src/widgets/ScoreLanes/story-edits.ts

<!-- done: 4 findings, files read: 7 -->
