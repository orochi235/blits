## Arrow-key scrubbing also scrolls the page
- where: apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)
- scenario: Focus the playhead slider in either score view and press Down on a scrollable page. The score seeks back 100 ms, but the same keystroke can scroll the page. The focused slider should consume the arrow key, as it already does for Home and End.
- evidence: read
- severity: medium
- size: line
- cause: missing default prevention on the arrow branch
- confidence: sure

## Dragging a link from a group bar can be canceled by touch scrolling
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.module.css:30 (touch-action selectors)
- scenario: Start a group link with Alt on a touch or pen pointer and drag vertically toward another lane in a scrollable view. HeaderLane starts and captures the pointer, but its bar is absent from the touch-action allowlist used by the other drag sources. Native scrolling can take the pointer and cancel the link.
- evidence: read
- severity: low
- size: line
- cause: group link source omitted from drag touch-action selectors
- confidence: likely

## Secondary presses on a header change the selected voice
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:48 (HeaderLane.select)
- scenario: Right-click a different group label or bar with one voice already selected. The header's pointer handler selects the group and changes what the inspector shows before the context menu opens. The same secondary press on a clip or Alt-press on the header leaves selection alone because their gesture entry points check the primary button.
- evidence: read
- severity: low
- size: line
- cause: header selection bypasses the primary-button guard
- confidence: sure

## Coincident score marks print their names on top of each other
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:21 (MarkLines), apps/playground/src/widgets/ScoreLanes/Marks.tsx:96 (InnerMarks)
- scenario: Click Add mark twice in the announced-marks editor without changing the default time. Both names are valid and reach the score, but they are drawn with identical positions and alignment, so the ruler cannot show both names legibly. Adding two marks in a voice or group also defaults both to 0 ms and causes the same collision inside its bar.
- evidence: read
- severity: medium
- size: function
- cause: label layout uses only the mark time
- confidence: sure

## An early announced mark loses the beginning of its label
- where: apps/playground/src/widgets/ScoreLanes/Marks.tsx:21 (MarkLines)
- scenario: Set an announced mark to 0 ms and give it a descriptive name such as “first chorus begins after the count-in.” Even at the default label width of 140 score units, the right-aligned text extends past x=0 and the SVG clips the beginning. The ruler should place the label where it can be read and reserve that actual span when drawing ticks.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts, apps/playground/src/widgets/ScoreLanes/Ruler.tsx
- size: function
- cause: unconditional leftward label placement
- confidence: sure

## Score color tracks can erase a sampled flash
- where: apps/playground/src/widgets/ScoreLanes/track.ts:20 (stops)
- scenario: In an 8000 ms composition, use a color-only function patch that is red except for a blue pulse from 160 to 175 ms. The playground's 241 samples include blue at about 166.7 ms, index 5. The gradient keeps every fourth sample and shows a solid red track even though the trace recorded the blue flash.
- evidence: read
- severity: medium
- size: function
- cause: fixed-stride color sampling discards changes between retained indices
- confidence: sure

## The span name and its failure status overlap in the label column
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:96 (HeaderLane)
- scenario: In the groups Storybook control, set label width to 60. The nested “intro · span” name begins at x=32 and “fell” ends at x=52 on the same baseline. The two labels overprint, and the name can run onto the time axis. The label and failure status need separate space in the supported width range.
- evidence: read
- severity: low
- size: function
- cause: unconstrained header label shares the status baseline
- confidence: sure

## Header selection buttons ignore synthesized clicks
- where: apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:101 (HeaderLane), apps/playground/src/widgets/ScoreLanes/HeaderLane.tsx:131 (HeaderLane)
- scenario: Activate a group’s exposed SVG selection button with an assistive technology that dispatches a click without pointer or keyboard events. Neither the bar nor the fallback label handles click, so selection never changes. The fold button in the same lane handles this activation through onClick.
- evidence: read
- severity: medium
- size: function
- cause: selection is wired only to pointer down and key down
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
