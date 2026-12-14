## Keyboard nudging a clip out of view drops focus
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:165 (ClipLane)
- scenario: Set the Controls story's duration to 1000 ms, focus drift's body, and press Shift+Right to move its start from 500 to 1500 ms. The focused polygon is removed and the newly focusable drift label never receives focus. Focus should follow the clip to the label so the next key can select it or continue from its position in the tab order.
- evidence: read
- severity: low
- fix:
- size: function
- cause: focusable body and fallback label swap without a focus handoff
- confidence: sure

## The clip menu offers hatch edits that motion clips cannot display
- where: apps/playground/src/widgets/ScoreLanes/ClipLane.tsx:35 (menuItems)
- scenario: In the playground, select a spring or another motion voice and choose Hatch both in its score menu. The edit writes the voice's freeze, but clipOf always suppresses freeze for motion, so there is no hatch and reopening the menu still shows No hatch. The menu should omit or disable hatch actions for a clip that cannot use them.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/blits/clip.ts
- size: design
- cause: hatch actions ignore whether the clip supports freeze
- confidence: sure

## A second link can close both branches of an any join
- where: apps/playground/src/widgets/ScoreLanes/story-edits.ts:25 (editLink)
- scenario: In Arrangement, Alt-drag wave's start onto drift's end, then Alt-drag settle's start onto drift's end. The first edit leaves drift's any join escapable through settle's end. The second makes both wave's end and settle's end wait on drift's end, but traversal treats the loop back through wave as an escape and accepts the second edit. It should reject the second edit because the join has no available branch left.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an already visited dependency is treated as satisfiable
- confidence: sure

## A new start anchor leaves the story clip freely movable
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx:124 (useEdits)
- scenario: In Arrangement, Alt-drag wave's body onto the end of pulse after ending pulse's loop. The story draws the resulting start anchor, but wave is still announced as unanchored and its body can still be dragged or nudged. A clip whose start is anchored should be locked, as the same story demonstrates with spin and rewind.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/story-edits.ts
- size: function
- cause: link edits never update clip lock state
- confidence: sure

## The open-loop arrow can take pointer presses from the previous lane
- where: apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx:42 (ClipHandles)
- scenario: Set Controls' Arrangement to a lane height of 16 and press near the top of pulse's loop arrow. Its 16-unit hit box starts 2 units above pulse's lane, so a press in the bottom of wave's lane can select pulse and end its loop. The hit box should stay in pulse's lane.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the arrow is centered on the inset clip body instead of its lane
- confidence: sure

## Files read
apps/playground/src/widgets/ScoreLanes/ClipHandles.tsx
apps/playground/src/widgets/ScoreLanes/ClipLane.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.stories.tsx
apps/playground/src/widgets/ScoreLanes/keys.ts
apps/playground/src/widgets/ScoreLanes/story-edits.ts

<!-- done: 5 findings, files read: 5 -->
