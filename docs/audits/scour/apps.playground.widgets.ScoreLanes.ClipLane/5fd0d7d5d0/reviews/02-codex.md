## Dragging the right edge of a clipped loop to the right can shorten it
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:59 (ClipHandles)
- scenario: In Controls, set duration to 1000 ms. Wave has two 1000 ms passes, with its pass handle drawn at the viewport boundary. Drag that handle 100 ms right and it emits one pass. A rightward drag should preserve or extend the loop.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/drag.ts
- size: function
- cause: the direction guard compares the snapped pass count with the viewport boundary in passes
- confidence: sure

## Extending a fade past the score boundary removes the control needed to shorten it
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:23 (ClipHandles)
- scenario: In Arrangement, tab to wave's fade-out spinbutton and press Shift+Right four times. The 250 ms fade grows to 4250 ms and its end passes the 6000 ms score boundary. The spinbutton unmounts and loses focus, so Shift+Left can no longer reverse the edit. The fade should remain keyboard-editable while its clip is visible.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fade-out control visibility follows the unbounded fade end
- confidence: sure

## Skipped clips offer timing edits
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:213 (ClipLane)
- scenario: Open Groups and use the fade or pass handle on the skipped flash clip. The harness changes the dashed outline in response, although the score documents the skipped clip as a selectable outline at its natural length with no timing edits.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: timing handles render for skipped clips
- confidence: sure

## The fade-out handle misses the documented slope corner
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:80 (ClipHandles)
- scenario: In Arrangement, grab wave's fade-out slope at the upper corner at 2000 ms. The handle is centered at 2250 ms on the top line, past that corner. The documented drag at the top corner falls on the clip body and moves the clip instead of adjusting its fade.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/drag.ts
- size: function
- cause: fade-out edits are anchored to the end of the fade instead of its onset
- confidence: sure

## Off-score clip labels have no keyboard selection target
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:114 (ClipLane)
- scenario: Set Controls duration to 1000 ms. Spin remains visible by name but has an empty polygon because its start is 2000 ms. The visible label is hidden from assistive technology, while tab focuses the empty polygon with no visible focus outline. The label should be the visible keyboard target when the clip body is outside the score, as it is for off-score headers.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: keyboard selection stays on the polygon when its geometry is empty
- confidence: sure

## Shortening a loop changes its fade again when the drag is released
- where: apps/playground/src/widgets/ScoreLanes/story-edits.ts:42 (editClips)
- scenario: In Arrangement, lengthen wave's fade-in from 300 ms to 1300 ms, then drag its end left to preview one 1000 ms pass. The preview draws with the 1300 ms fade-in, while releasing clamps it to 1000 ms and redraws the slope. The last drag preview should show the same fade as the committed edit.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: preview and commit apply different pass-edit rules
- confidence: sure

## A fade-in that ended before the viewport can intercept label gestures
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:24 (ClipHandles)
- scenario: Render a clip starting at -250 ms with a 100 ms fade-in and a 1000 ms pass. The body is clipped at 0, but the handle is drawn at -150 ms in the label column and captures pointer presses there as fade edits. The handle should stay within the timeline or be hidden when its corner is outside the view.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fade-in position is clamped only at the right boundary
- confidence: sure

## The fade-out circle covers the pass handle at the minimum lane height
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:80 (ClipHandles)
- scenario: Set Controls lane height to 16 and try dragging down the center of wave's right edge, where the pass slider is drawn. Its rect is only four units tall, and the fade-out circle painted above it covers its entire centerline. The pointer edits the fade instead of the loop. The two targets should have separate usable hit areas at the supported lane height.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the pass hit strip and fade-out circle share a centerline
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx
apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/story-edits.ts

<!-- done: 8 findings, files read: 5 -->
