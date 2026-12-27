## An Alt-drop can attach a dependency to the nonexistent end of an open loop
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:131 (useGesture)
- scenario: In Arrangement, Alt-drag wave's body to the right half of pulse's bar. The gesture writes a link to pulse's end based on the midpoint of the visible bar, even though pulse repeats indefinitely and the viewport edge is not an end. Starting the same gesture from an open header already excludes its end.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/gesture.ts
- size: function
- cause: target edge picking uses a viewport-clipped end without checking for an open loop
- confidence: sure

## An absent custom mark can resolve to an inherited JavaScript property
- where: apps/playground/src/widgets/ScoreLanes/link.ts:20 (markAt)
- scenario: The playground's marks editor accepts `constructor` as a custom mark name. When a named anchor still refers to that mark after it is removed from the target, the target's built-in marks object (made by builtInOf) supplies Object.prototype's constructor, which linkTime treats as a time and passes to scale.x, yielding an invalid SVG path. An absent custom mark should suppress the line.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/link.ts
- size: line
- cause: unchecked lookup of a custom mark in the built-in marks object
- confidence: sure

## Dragging the loop arrow gives a different result from its documented action
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:150 (useGesture)
- scenario: In Arrangement, drag pulse's loop arrow left by roughly 600 ms from its position near the end of the 6000 ms view. The drag starts from the viewport boundary, snaps to seven passes, and commits seven. Clicking the arrow commits one, as does pressing Enter. The score table in apps/playground/README.md documents one pass for dragging either way or pressing Enter.
- evidence: read
- severity: medium
- fix: apps/playground/README.md
- size: line
- cause: the score table describes an activation and a duration drag as the same operation
- confidence: sure

## A fallback fade-in link lands later than the fade it labels
- where: apps/playground/src/widgets/ScoreLanes/link.ts:41 (linkTime)
- scenario: The playground can supply a staggered clip whose first subject is delayed, setting lead in clipOf. For a link to an unfixed in mark on a clip starting at 1000 ms with 200 ms lead and a 400 ms fade-in, the fallback draws the link at 1600 ms. The fade ramps from 1000 ms and its upper corner and fade handle are at 1400 ms. The fallback should meet the same boundary.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/link.ts
- size: line
- cause: fallback measures fade-in from the first visible pass instead of the cue
- confidence: sure

## A locked score clip captures a touch it cannot use
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:64 (useGesture)
- scenario: On a touch device, start scrolling on spin's locked body in Arrangement. The CSS deliberately leaves scrolling enabled on locked bodies, but the press starts a captured body drag until the browser cancels it. During that interval, another touch on the ruler is ignored as an existing drag, even though the first press could only select spin. Locked body presses should leave the gesture available for actual edits and scrubs.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/gesture.ts
- size: line
- cause: start guard covers skipped clips but leaves ordinary locked body drags enabled
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx
apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/gesture.ts
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/link.ts
apps/playground/src/widgets/ScoreLanes/story-edits.ts

<!-- done: 5 findings, files read: 7 -->
