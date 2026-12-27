## Link drops can choose an end that is outside the viewport
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:129 (useGesture.onUp)
- scenario: In Arrangement, Alt-drag from wave's body to the right half of pulse's open-ended bar. The drop emits an end dependency because the viewport boundary is treated as the target's end. Pulse has no finite end, so its start is the only available edge. The same mismatch occurs for an open header, whose source gesture explicitly excludes its infinite end.
- evidence: read
- severity: medium
- size: function
- cause: clipped hit bounds used to choose the dependency edge
- confidence: sure

## An empty clip exposes fade and pass controls without a visible pass
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:223 (ClipLane)
- scenario: Select a placed clip flagged empty because none of its subjects has a visible pass. The label is correctly the body selection target, but ClipHandles still mounts numeric editing controls if the start is in view and has no positive lead. In particular, shownEnd equals start for an empty clip, which passes ClipHandles' visibility check and exposes a fade-in control for a nonexistent bar.
- evidence: read
- severity: low
- size: line
- cause: empty flag omitted from handle visibility
- confidence: sure

## Dragging an open-loop arrow can leave several passes instead of one
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:150 (useGesture.onUp)
- scenario: In Arrangement at its default six-second duration, drag pulse's arrow left by about 300 ms on the ruler. The viewport is 8⅓ passes past its start, so the edit snaps to eight passes. The playground README promises that dragging the arrow, like pressing Enter, ends the loop at one pass. A stationary click and Enter already take that path.
- evidence: read
- severity: medium
- size: function
- cause: the loop arrow's motion uses viewport-relative pass editing
- confidence: sure

## End dependencies can land at a different time from the placed end mark
- where: apps/playground/src/widgets/ScoreLanes/link.ts:34 (linkTime)
- scenario: Anchor another voice after a staggered voice whose last subject plays past the voice's placed end. clipOf preserves both the placed mark and the longer drawn bar, and linksOf represents an after dependency as an unmarked end edge. linkTime ignores marks.end on that path and attaches the line at shownEnd, after the time the dependent voice actually waits for.
- evidence: read
- severity: medium
- size: line
- cause: unmarked end edges bypass the placed mark lookup
- confidence: sure

## The fallback fade-in link adds the delay before the first visible pass
- where: apps/playground/src/widgets/ScoreLanes/link.ts:41 (linkTime)
- scenario: For a delayed-entry clip with an in link and no placed in mark yet, a cue at 100 ms with a 200 ms lead and a 250 ms fade puts the fallback link at 550 ms. The drawn fade starts at the cue and reaches its top at 350 ms, so the link misses its boundary by the lead. The clip builder supplies lead for delayed subjects and ClipHandles uses fadeStart for the same boundary.
- evidence: read
- severity: low
- size: line
- cause: fade fallback measured from first visible pass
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
