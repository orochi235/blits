## A second pointer can take over or prematurely finish an open-score drag
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:68 (Lanes)
- scenario: Drag the ruler with one finger, then tap a clip with another finger while the first remains down. The clip press replaces the scrub drag, and either finger can drive or end the edit. The pointer that began the gesture should own it through release or cancellation.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: shared drag state without a pointer ID
- confidence: sure

## An open-score drag commits the last move instead of the release position
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:120 (Lanes)
- scenario: Drag a clip to one position, then release at a different coordinate without an intermediate pointermove being delivered. The handler commits the old preview, even though link and group drops use the release coordinates. Ruler scrubbing also omits the release coordinate.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: release reuses preview or skips scrubbing
- confidence: sure

## Any finger moving over a collapsed score can scrub while another finger holds it
- where: apps/playground/src/widgets/ScoreLanes/Strips.tsx:39 (Strips)
- scenario: Hold one finger on the collapsed ruler and touch the score with a second finger at a different time. The second touch jumps the playhead and releasing it stops the first finger from scrubbing, even though the first finger is still captured.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: boolean hold state shared by all pointers
- confidence: sure

## Clipped fade-ins turn backward at the viewport boundary
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:71 (slopePolygon)
- scenario: Set a bar to start at 900 ms with a 400 ms fade-in and show the score through 1000 ms. The polygon runs to full height at 1300 ms, then doubles back to full height at 1000 ms, where the bar should only be a quarter high. A clip starting entirely after the view can likewise draw backward from its start into the score.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: unclipped fade-in vertex and missing visible-interval check
- confidence: sure

## The ruler draws its exact-end tick label outside the SVG
- where: apps/playground/src/widgets/ScoreLanes/Ruler.tsx:45 (Ruler)
- scenario: Open a 6000 ms score with the default label width. The ruler generates a 6000 ms tick and draws its text starting at x=1003, beyond the 1000-unit viewBox, so the 6s label is clipped.
- evidence: read
- severity: low
- fix: same file
- size: line
- cause: every tick label is offset to the right
- confidence: sure

## The collapsed scrubber drops the release coordinate
- where: apps/playground/src/widgets/ScoreLanes/Strips.tsx:45 (Strips)
- scenario: Release a captured scrub at a different x from the last delivered move. The handler clears the hold without scrubbing there, leaving the playhead at the last move or press.
- evidence: read
- severity: low
- fix: same file
- size: line
- cause: pointerup only clears the hold
- confidence: sure

## Context-menu presses can start score edits and scrubs
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:68 (Lanes)
- scenario: Right-click the ruler to open the browser context menu. The pointerdown already jumps the playhead. A right-button drag on a clip can also preview and commit a move, and right-clicking the collapsed score scrubs there too.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: function
- cause: gesture starts accept every mouse button
- confidence: sure

## Arrow keys can skip a valid pass stop
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:139 (Lanes.keyEdit)
- scenario: A backward clip starting from 2.25 passes can have stops at 1, 2 and 2.25. Press Left once on its end handle at 2.25. The code targets 1.25 and snaps to 1, skipping the adjacent stop at 2, even though Right from 2 moves to 2.25.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/drag.ts
- size: function
- cause: keyboard adjustment uses a fixed pass distance for uneven stops
- confidence: sure

## The collapsed score shows a skipped clip as a played weight
- where: apps/playground/src/widgets/ScoreLanes/Strips.tsx:80 (Strips)
- scenario: Close the tracks in the Groups story, which provides a skipped flash clip and no sampled track. The expanded clip is a dashed outline, but the collapsed score fills its weight across its natural duration and brightens it behind the playhead, implying it ran.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: collapsed fallback ignores the skipped flag
- confidence: sure

## Long fades can make the bar cross itself
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:70 (slopePolygon)
- scenario: Shorten a two-pass clip with a 700 ms fade-in and 300 ms fade-out to one 500 ms pass. The bar goes to full height at 700 ms, doubles back to 200 ms at full height, and slopes to the baseline at 500 ms. The drawn fade should stay inside the clip and show the overlap rather than fold over itself.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: polygon assumes the fade-in ends before the fade-out begins
- confidence: sure

## Group drops are accepted beyond the left edge of the score
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:118 (Lanes.onUp)
- scenario: Drag a label and release to the left of the SVG at the height of another clip. Pointer capture delivers the release, and the negative x still passes the label check, so the two clips are grouped even though the release missed the label column.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: drop zone has an upper x bound only
- confidence: sure

## The ruler reports out-of-range values and the playhead disappears past the score end
- where: apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)
- scenario: In the Controls story, shorten duration to 1000 ms while the playhead is 1300 ms. The slider exposes 1300 against a maximum of 1000, and both score views place the playhead outside the SVG even though their played fill clamps to the end.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx, apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: function
- cause: played fill and playhead use different bounds
- confidence: sure

## Group brackets use separate columns for disjoint groups passed in reverse lane order
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:130 (groupBrackets)
- scenario: Supply group B first, occupying lanes 2 and 3, then group A occupying lanes 0 and 1. These groups can share a column, but A is assigned a second one, shifting all clip menus left as if the brackets overlapped.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: column reuse assumes groups arrive in increasing lane order
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/Ruler.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/Strips.tsx
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 13 findings, files read: 6 -->
