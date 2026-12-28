## Arrow keys scrub the score and scroll the page
- where: apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)
- scenario: Focus the playhead slider in a scrollable playground page and press ArrowDown → the score seeks back by 100 ms and the browser also scrolls the page. Handled slider arrows should consume the key, as Home and End already do.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: arrow handling leaves the browser default active
- confidence: sure

## A secondary-button press selects a group and changes the inspector
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:48 (HeaderLane)
- scenario: Select a voice in the playground, then right-click a different group's label or bar to open the browser context menu → the inspector switches to the group on pointer-down. A secondary press should leave the selection alone, as it does on a clip or an Alt-press on the group bar.
- evidence: read
- severity: low
- fix:
- size: line
- cause: header selection bypasses the primary-button guard
- confidence: sure

## Old sampled tracks hide clip edits for as long as the score stays collapsed
- where: apps/playground/src/widgets/ScoreLanes/Strips.tsx:105 (Strips)
- scenario: Open the score, let sampling finish, collapse the score, then change a voice's start in its inspector without changing the composition length → its strip keeps drawing the old sampled timing indefinitely. The closed score should show the edited start, at least through the current clip outline until new samples are available.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/useCourses.ts
- size: function
- cause: collapsed rendering prefers retained tracks while resampling is suspended
- confidence: sure

## A short color cue can disappear between retained gradient stops
- where: apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)
- scenario: In a 6000 ms playground composition, author a color-only cue whose color appears at one sampled frame near 50 ms. The 241 track samples land near 0, 33, 50, 83 and 100 ms at indices 0 through 4 → the stride of four skips the colored sample at index 2, and the gradient remains transparent. A sampled change from transparent to color and back should appear in the track.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed-stride decimation skips color changes
- confidence: sure

## Coincident score announcements print their labels on top of each other
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:21 (MarkLines)
- scenario: In the marks and hits composition, announce "chorus" at 3000 ms alongside its existing "beat" announcement → both labels are right-aligned at the same x coordinate on the same baseline, making the text unreadable. Both names should be legible so the reader can identify either anchor.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/Ruler.tsx, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: every announcement label uses the same baseline
- confidence: sure

## A longer span name obscures its fell status
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:97 (HeaderLane)
- scenario: Rename a nested span that fell to "Introduction and opening transition" in the group inspector → its unbounded name runs across the right-aligned "fell" text on the same baseline. The span name and its status should have separate space.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css
- size: function
- cause: the header label has no width constraint or reservation for status text
- confidence: sure

## Group selection buttons ignore assistive activation via click
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:135 (HeaderLane)
- scenario: Use a screen reader or voice control that activates the group bar by dispatching a click → the SVG button receives no pointer-down or key-down and the group inspector does not open. Activating the group button should select the group, as activating the neighboring fold button already toggles it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: group selection listens only for pointer-down and specific keys
- confidence: sure

## Files read
apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
apps/playground/src/widgets/ScoreLanes/Marks.tsx
apps/playground/src/widgets/ScoreLanes/Ruler.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css
apps/playground/src/widgets/ScoreLanes/Strips.tsx
apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx
apps/playground/src/widgets/ScoreLanes/track.ts

<!-- done: 7 findings, files read: 7 -->
