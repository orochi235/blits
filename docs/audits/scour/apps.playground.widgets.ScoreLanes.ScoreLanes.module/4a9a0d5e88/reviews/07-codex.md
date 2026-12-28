## Arrow keys scroll the page while scrubbing the ruler
- where: apps/playground/src/widgets/ScoreLanes/Ruler.tsx:37 (Ruler)
- scenario: Focus the playhead slider on a scrollable page and press Arrow Down. The playhead moves back by 100 ms and the browser still performs its default scroll. The slider should consume the arrow key, as it already does for Home and End.
- evidence: read
- severity: medium
- fix: none
- size: line
- cause: missing preventDefault for nudge keys
- confidence: sure

## Header labels spill into the timeline and overlap the span status
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:96 (HeaderLane)
- scenario: Choose the Groups score in the Controls story and move Label Width to 60. The nested “intro · span” label begins at x=32 and extends past the time-axis boundary. The “fell” indicator ends at x=52 on the same baseline and overlaps the label. The header should keep both readable within the label column.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: unbounded header text and no reserved status width
- confidence: sure

## Non-primary pointer presses select headers
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:48 (HeaderLane)
- scenario: Right-click an unselected group label or its bar while a clip is selected. The header takes selection before the context menu opens. Clip labels and bodies, and Alt-presses on the same header bar, already reject non-primary pointer presses.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: missing primary-pointer check
- confidence: sure

## Coincident named marks overprint each other
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:18 (MarkLines, InnerMarks)
- scenario: Give two announcements different names at the same score time, or give two marks on a voice the same offset. Both labels survive deduplication and render at the same coordinates, making their text unreadable. The shared time should still let the reader identify both names.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: independent text placement at a shared anchor
- confidence: sure

## Track gradients can drop a color change present in the samples
- where: apps/playground/src/widgets/ScoreLanes/track.ts:16 (stops)
- scenario: The playground samples 241 points for a color-only voice. If a short accent color appears at samples 121 and 122 and the surrounding samples return the base color, the default stride of four reads 120 and 124 and omits the accent entirely. The score should still show the recorded color change.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx
- size: function
- cause: fixed-stride decimation ignores changes between selected samples
- confidence: sure

## Collapsed tracks can show playback for rows waiting for placement
- where: apps/playground/src/widgets/ScoreLanes/Strips.tsx:104 (Strips)
- scenario: After tracks have finished sampling in the playground, edit a voice so its start waits on an announcement that has yet to resolve, then collapse the score. useCourses retains the previous tracks, and Strips forwards the old track even when the current row is pending. A row waiting for placement should have no playback trace.
- evidence: read
- severity: medium
- fix: none
- size: line
- cause: pending state suppresses only the fallback polygon
- confidence: sure

## A header starting at the viewport end loses its visible selection target
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:43 (HeaderLane)
- scenario: In the Groups story, set the duration to a group's start, or in the playground place a group at the exact score duration. The inclusive intersection marks the bar visible, but its polygon collapses to a vertical segment at the right edge. The label is hidden from assistive technology and removed from the tab order, so keyboard selection is assigned to an invisible target.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: a zero-width bar counts as a visible button
- confidence: sure

## Repeating hit notches stop before the visible score ends
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:45 (tickTimes)
- scenario: In the playground, author a 60-second score with a 250 ms voice set to loop and a hit 100 ms into the pass. The mix can book 240 hits, but the lane stops showing them after the 200th, just before 50 seconds. The visible remainder should still indicate that the hits repeat.
- evidence: read
- severity: low
- fix: none
- size: function
- cause: pass-count cap silently truncates the time range
- confidence: sure

## Files read
apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx
apps/playground/src/widgets/ScoreLanes/Marks.tsx
apps/playground/src/widgets/ScoreLanes/Ruler.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css
apps/playground/src/widgets/ScoreLanes/Strips.tsx
apps/playground/src/widgets/ScoreLanes/TrackLayers.tsx
apps/playground/src/widgets/ScoreLanes/track.ts
<!-- done: 8 findings, files read: 7 -->
