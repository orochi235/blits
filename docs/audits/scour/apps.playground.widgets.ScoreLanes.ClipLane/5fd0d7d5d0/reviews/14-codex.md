## Dropping a link on the right half of an open loop anchors to an end that never occurs
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:131 (useGesture.onUp)
- scenario: In Arrangement, Alt-drag wave's body onto the right half of pulse's bar. The hit test uses the visible score boundary as pulse's end and emits a link waiting on pulse.end. Pulse loops forever. The equivalent header gesture already excludes an open end when picking the source edge.
- evidence: read
- severity: medium
- size: function
- cause: clipped bar boundary treated as an available end mark
- confidence: sure

## Skipped clips can still be edited by grouping another clip with them
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:44 (menuItems)
- scenario: In Groups, select settle and choose "Group with flash", or drag settle's lane label onto flash's. Both paths accept the skipped clip and the story gives flash a group and bracket. The README lists no editing action for the skipped outline, and flash itself has no menu with which to leave that group.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/drag.ts
- size: function
- cause: group target selection does not check skipped state
- confidence: sure

## A clip with no pass control cannot start an end link from its right edge
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:79 (ClipHandles)
- scenario: In Arrangement, Alt-drag from drift's right edge onto the left half of wave's body to replace the existing end join. Drift has pass 0, so the continuation arrow is passive and the press goes through to the body. The story writes a new start link and leaves the end join intact. The README assigns an Alt-drag from the right edge to the end anchor.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/gesture.ts
- size: design
- cause: availability of end linking is coupled to whether passes can be edited
- confidence: sure

## The fallback in link starts its fade clock at the visible body
- where: apps/playground/src/widgets/ScoreLanes/link.ts:42 (linkTime)
- scenario: Draw a preview clip with start 100 ms, lead 300 ms, fadeIn 250 ms, and a link to its named in before the compiled marks arrive. The slope uses the cue at 100 ms and is already fully risen at the visible entry at 400 ms. The link ends at 650 ms, in the flat body. It should use 350 ms, the end of the rise, with any viewport clipping applied consistently.
- evidence: read
- severity: low
- size: line
- cause: the fallback uses bodyStart instead of fadeStart
- confidence: sure

## The score's SVG buttons ignore click-only activation
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:134 (ClipLane), apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:183 (ClipLane), apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:95 (ClipHandles)
- scenario: Activate the focused Wave selection button or Pulse's end-loop button from assistive technology that dispatches a click without a pointer press or key event. Neither action fires. The role and accessible name expose buttons, but selection and loop termination only listen for pointer-down or explicit keys.
- evidence: read
- severity: low
- size: function
- cause: button actions have no click handler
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
