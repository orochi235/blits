## The fade-in handle spills into the label column when the fade is already over at time zero
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:24 (ClipHandles)
- scenario: A clip starts at −500 ms, fades in for 100 ms and runs past zero → the body is correctly clipped at time zero, but its interactive fade handle is drawn at −400 ms over the labels rather than being hidden or kept on the time axis.
- evidence: read
- severity: medium
- size: line
- cause: fade-in coordinates clamp only the right edge
- confidence: sure

## The fade-in handle covers most of the pointer target for the pass handle
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:26 (ClipHandles)
- scenario: In Controls set duration to 1000 ms and lane height to 16, then move wave's start past 700 ms but before 1000 ms → its fade-in and displayed end both clamp to the right edge. The four-unit-high pass handle sits under the later-painted four-unit-radius fade circle, and only a small lower wedge remains inside the score. A press at the center of the pass control starts a fade edit instead.
- evidence: read
- severity: medium
- size: function
- cause: collision check requires a visible fade-out handle
- confidence: sure

## Clips outside the visible score leave invisible buttons in the tab order
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:148 (ClipLane)
- scenario: Set Controls duration to 1000 ms and tab through the clip buttons → spin starts at 2000 ms, so its polygon has no points or visible focus outline, yet the tab stop still accepts selection and move commands.
- evidence: read
- severity: medium
- size: function
- cause: empty clip polygon rendered as a focusable button
- confidence: sure

## Ending a loop from the keyboard drops focus
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:90 (ClipHandles)
- scenario: In Arrangement, tab to the pulse loop arrow and press Enter → the edit succeeds, but rendering removes the focused button and inserts a different pass slider. Focus falls back to the document, interrupting the keyboard path to change the newly finite pass count.
- evidence: read
- severity: medium
- size: function
- cause: replacement end control receives no focus
- confidence: sure

## Group-cut clips can display their fade-in handle past the end of the body
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:24 (ClipHandles)
- scenario: In Groups, increase the settle fade-in to 1200 ms → the open loop's own fade limit is unbounded, but its parent cuts its body at 4200 ms. The handle sits at 4500 ms over empty space, beyond the clip it adjusts.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/drag.ts
- size: function
- cause: fade-in handle placement and allowed range ignore the group cut
- confidence: sure

## The score stories scrub local state instead of a blits clock
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:113 (usePlayhead)
- scenario: Scrub Arrangement or Groups, or scrub either view in Controls → the story stores the time in React state or Forge args and never seeks a blits mix. Opening the panel gives no story mix whose seek can move that playhead, contrary to CLAUDE.md's demo clock and scrubbing rules.
- evidence: read
- severity: medium
- size: design
- cause: story playhead has no mix or transport
- confidence: sure

## The Arrangement story accepts circular waits
- where: apps/playground/src/widgets/ScoreLanes/story-edits.ts:7 (editLink)
- scenario: Alt-drag the wave end onto the spin start → the story adds a wait from wave end to spin start while the seeded wait from spin start to wave end remains. It displays two mutually dependent anchors that the playground's composition editor rejects.
- evidence: read
- severity: medium
- size: function
- cause: link edits skip dependency cycle validation
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx
apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/story-edits.ts
<!-- done: 7 findings, files read: 5 -->
