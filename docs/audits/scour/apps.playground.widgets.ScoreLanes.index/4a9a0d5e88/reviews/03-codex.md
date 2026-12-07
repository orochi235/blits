## A second pointer can move or commit the first pointer's gesture
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:88 (Lanes.onMove)
- scenario: Drag a clip with one finger, then tap or move another finger over the score → the second pointer can replace the drag, update its preview from the wrong coordinates, or commit it on release. The collapsed score likewise scrubs on any pointer move while one finger is down and stops on any pointer release. Only the pointer that started the gesture should update or finish it.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: function
- cause: gesture state has no owning pointer ID
- confidence: sure

## Pointer release commits the last move sample instead of the drop position
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:96 (Lanes.onUp)
- scenario: Press a clip, move it 100 ms, then release at 200 ms in a pointerup whose coordinates differ from the last delivered move → the 100 ms preview is committed. If there was no delivered move at all, no edit is committed. Open and collapsed scrubbing also ignore the release coordinates. The final event should determine the edit or scrub position.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: function
- cause: release does not sample edit or scrub coordinates
- confidence: sure

## The open-loop end control responds to keyboard activation but ignores a pointer click
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:120 (Lanes.onUp)
- scenario: Click the end-loop arrow on an infinite repeating clip without moving → pointerdown starts an end drag, but pointerup has no preview to commit. Enter on the same arrow calls dragEdit with zero delta and ends the loop. A pointer activation of the button should also end it.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
- size: function
- cause: pointer activation requires a move-generated preview
- confidence: sure

## A group drag can be committed outside the score's left edge
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:118 (Lanes.onUp)
- scenario: Drag a clip label left out of the SVG and release beside a different clip's lane → pointer capture delivers the release with negative x, which passes the label check and groups the clips. A drop outside the label column should cancel the gesture.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: group drop and highlight check only the label column's upper bound
- confidence: sure

## Anchor links detach from clip edges during the drag preview
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:149 (Lanes.edgeAt)
- scenario: Drag the end handle of a clip that another clip waits on → its outline and end handle move with the preview, but the anchor line stays at the old end until commit. The line should follow the displayed edge.
- evidence: read
- severity: low
- fix:
- size: line
- cause: link endpoints use raw clips while drawing uses preview clips
- confidence: sure

## A short pass stop can be skipped by the keyboard
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:139 (Lanes.keyEdit)
- scenario: Give a clip custom stops of 1, 1.25, and 2, as permitted by Clip.stops. At 1 pass, one ArrowRight targets and chooses 2, skipping 1.25. The keyboard should visit each available stop in order.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/drag.ts
- size: function
- cause: keyboard step assumes one whole pass between adjacent stops
- confidence: sure

## Collapsing the score hides announced time marks
- where: apps/playground/src/widgets/ScoreLanes/Strips.tsx:69 (Strips)
- scenario: Open a score with an announced time, then collapse its lanes → the named guide disappears from the compact timeline, even though the same time range, ruler, and lanes are still visible and scrubbable. ScoreMark is documented as a named time drawn down every lane.
- evidence: read
- severity: low
- fix:
- size: line
- cause: compact renderer omits the score's marks
- confidence: sure

## The ruler places labels beyond its own right edge
- where: apps/playground/src/widgets/ScoreLanes/Ruler.tsx:45 (Ruler)
- scenario: Render the default-width label column with a duration of 6000 ms → the generated 6s tick sits at x=1000 and its label starts at x=1003, outside the SVG viewBox. A generated endpoint label should be visible.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed rightward text offset at the end of the axis
- confidence: sure

## Fades extending beyond the viewport bend the clip outline back into view
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:64 (slopePolygon)
- scenario: Draw a clip starting at 900 ms with a 400 ms fade-in in a 1000 ms view → the polygon keeps its full-height fade vertex at 1300 ms, puts the end vertices at 1000 ms, and doubles back. The visible polygon should stop at 1000 ms at one-quarter of its fade-in height. A group cut during the fade-in produces the same reversal inside the score.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: end is clipped without clipping or interpolating the incoming slope
- confidence: sure

## Group brackets waste label columns when groups arrive out of lane order
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:130 (groupBrackets)
- scenario: Supply clips in an array where group A appears first and occupies lanes 4–5, followed by group B on lanes 0–1 → their nonoverlapping brackets take separate columns and push clip menus further into the label area. The bracket contract says nonoverlapping intervals share a column, and clips specify their lane independently of array order.
- evidence: read
- severity: low
- fix:
- size: function
- cause: interval placement assumes increasing first lane
- confidence: sure

## A child that starts after its group's cut draws a bar before it starts
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:79 (clipPolygon)
- scenario: Give a clip a start at 3000 ms and an ancestor cut at 2000 ms, for example after moving a child past its owner's scheduled end → the polygon starts at 3000 ms and folds back to 2000 ms, drawing a clickable interval during which the clip never runs. A cut before the start leaves no visible run.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cut can make the displayed interval negative
- confidence: sure

## Secondary mouse buttons can edit or scrub the score
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:69 (Lanes.begin)
- scenario: Right-drag a clip or press the mouse wheel on the ruler → the handler captures the pointer and begins an edit or scrub, so a context-menu or auxiliary-button gesture can change the score. Only primary-button presses should start these gestures, including on the collapsed score.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: function
- cause: pointerdown starts gestures without checking the initiating button
- confidence: sure

## The ruler can announce a value greater than its slider maximum
- where: apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)
- scenario: End on a ruler with a duration of 1000.75 ms → onScrub receives 1000.75, but the rendered slider reports a current value of 1001 and a maximum of 1000.75. The accessibility value should remain within the advertised range.
- evidence: read
- severity: low
- fix:
- size: line
- cause: current slider value is rounded independently of its bounds
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/Ruler.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/Strips.tsx
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 13 findings, files read: 6 -->
