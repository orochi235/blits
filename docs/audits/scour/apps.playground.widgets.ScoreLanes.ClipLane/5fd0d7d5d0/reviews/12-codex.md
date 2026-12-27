## An open-loop arrow drag does not reliably end the loop at one pass
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:150 (onUp)
- scenario: In Arrangement, pulse starts at 1000 ms, has 600 ms passes and is open at the 6000 ms viewport edge. Dragging its arrow 600 ms left takes the general end edit and snaps to seven passes. The playground README says dragging this arrow ends the loop at one pass, which is also what clicking it or pressing Enter does.
- evidence: read
- severity: medium
- size: line
- cause: open-loop drags use viewport-relative pass snapping
- confidence: sure

## Releasing an open-loop arrow far above or below its lane can count as a click
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:147 (onUp)
- scenario: Press pulse's loop arrow, move vertically onto another lane and release with the same x coordinate. The score captures the pointer, the horizontal-only movement test classifies this as a press without a drag, and pulse becomes finite even though the arrow was released outside its hit area.
- evidence: read
- severity: low
- size: function
- cause: click detection ignores vertical pointer travel
- confidence: sure

## A mouse drag stays active after its initiating button is released during a chord
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:106 (onMove)
- scenario: Start moving wave with the left mouse button, press and hold the right button, release the left button, and move again with only the right button held. Pointer Events report button changes during a chord as pointermove, and send pointerup only for the last button. The widget keeps previewing and commits when the right button is released, at a different position from where the left button was released.
- evidence: read
- severity: low
- size: function
- cause: movement and commit track pointer ID without tracking the initiating button
- confidence: sure

## A preview link to the fade-in boundary is offset by the clip's lead
- where: apps/playground/src/widgets/ScoreLanes/link.ts:41 (linkTime)
- scenario: Draw a preview clip that starts at 0 ms, becomes visible at 200 ms, and fades in over 400 ms, with a link to its built-in in mark and no compiled position for that mark. The clip polygon and fade control put the fade top at 400 ms. The fallback link calculation lands at 600 ms, treating the visible entry as the start of the fade.
- evidence: read
- severity: low
- size: line
- cause: fallback adds fade duration to visible entry instead of fade start
- confidence: sure

## An unresolved custom mark can return an inherited object member as its time
- where: apps/playground/src/widgets/ScoreLanes/link.ts:20 (markAt)
- scenario: Author a mark named constructor as in the Timing tests, and link to it on a voice paused before that mark can be reached. The score can have placed built-in marks while the custom mark is still missing from inner. The built-in lookup returns Object's constructor function where a number or undefined is expected, and link rendering can produce a NaN SVG coordinate instead of omitting the unresolved link.
- evidence: read
- severity: low
- size: line
- cause: arbitrary mark names are looked up on a prototype-bearing built-in record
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
