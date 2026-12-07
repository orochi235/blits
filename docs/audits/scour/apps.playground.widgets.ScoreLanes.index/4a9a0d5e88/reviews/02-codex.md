## Releasing an edit drag can commit an earlier pointer position
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:120 (Lanes.onUp)
- scenario: Move a clip, then release farther along the lane than the last delivered pointermove. The committed start comes from the earlier preview even though the release event has the final coordinates. Scrubs in both views also omit the release position.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: function
- cause: release ignores coordinates for clip edits and scrubbing
- confidence: sure

## The open score lets a different pointer control or end an active drag
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:88 (Lanes.onMove)
- scenario: Hold a clip with one touch and put a second finger down elsewhere on the score. Moving the second finger over the score can move the first finger's clip, and lifting it can commit or clear the drag while the first finger is still down. A drag should respond to its initiating pointer.
- evidence: read
- severity: medium
- size: function
- cause: active drag has no pointer ID
- confidence: sure

## The closed score mixes scrubs from multiple fingers
- where: apps/playground/src/widgets/ScoreLanes/Strips.tsx:39 (Strips)
- scenario: Start scrubbing with one finger, then touch the ruler with a second finger and lift it. The playhead jumps to the second finger and the first finger can no longer scrub because either pointer's release clears the shared flag.
- evidence: read
- severity: medium
- size: function
- cause: shared boolean tracks capture for all pointers
- confidence: sure

## One arrow keypress can skip an available pass stop
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:139 (Lanes.keyEdit)
- scenario: Focus an end handle at 1 pass with valid stops [1, 1.25, 2] and press Right. It jumps to 2, and Left from 2 jumps back to 1, so the intermediate stop cannot be selected with the keyboard.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/drag.ts
- size: function
- cause: keyboard simulates a full-pass drag instead of stepping through stops
- confidence: sure

## The ruler can expose a value above its ARIA maximum
- where: apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)
- scenario: Set the score duration to 1000.6 ms and press End on its ruler. When the caller echoes that position, the slider reports a current value of 1001 against a maximum of 1000.6. The current value should stay inside the slider's advertised range.
- evidence: read
- severity: low
- size: line
- cause: rounding applies only to the current value
- confidence: sure

## The ruler clips the label at the end of the score
- where: apps/playground/src/widgets/ScoreLanes/Ruler.tsx:44 (Ruler)
- scenario: Open the default six-second arrangement. The generated 6s label starts at x=1003, beyond the 1000-unit SVG viewport, so it disappears. Labels close to the end can also be partially clipped.
- evidence: read
- severity: low
- size: function
- cause: tick labels always start to the right of their time
- confidence: sure

## A fade-in clipped by the viewport draws a full-height edge
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:71 (slopePolygon)
- scenario: A clip starts at 800 ms on a 1000 ms score and fades in over 400 ms. Its fill should be half-height at 1000 ms. The polygon puts the fade-in peak at 1200 ms and connects it back to a full-height point at 1000 ms, creating a vertical seam and a folded outline.
- evidence: read
- severity: medium
- size: function
- cause: clipping interpolates fade-out only
- confidence: sure

## Shortening a clip can make its fade polygon double back
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:71 (slopePolygon)
- scenario: Trim a two-pass clip with 500 ms passes and two 400 ms fades to one pass. The fade-in top ends at 400 ms and the fade-out top begins back at 100 ms. Connecting those corners produces a self-intersecting polygon instead of a bounded silhouette for the shortened clip. A group cut can create the same overlap.
- evidence: read
- severity: medium
- size: function
- cause: polygon assumes fade segments do not overlap
- confidence: sure

## A clip cut before its start draws a bar before it begins
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:80 (clipPolygon)
- scenario: Move a clip under a group so it starts at 3000 ms after the group cuts it at 2000 ms. The polygon joins the clip's start backward to the cut and fills part of the 2000–3000 ms range, although the clip has no playable interval there.
- evidence: read
- severity: medium
- size: function
- cause: polygon construction accepts an end before the start
- confidence: sure

## A blank lane truncates a header's block before deeper rows
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:141 (blockEnd)
- scenario: Give a depth-0 header lane 0, a depth-1 member lane 2, and the next depth-0 row lane 3. The budget line stops at lane 0 because lane 1 has no row. The documented block includes the deeper member up to the next row whose depth is no greater.
- evidence: read
- severity: low
- size: function
- cause: a missing lane is treated as the end of the block
- confidence: sure

## Group brackets waste columns when clips are supplied out of lane order
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:130 (groupBrackets)
- scenario: Supply one role's clips in lanes 4 and 5 before another role's clips in lanes 0 and 1. The two disjoint brackets occupy separate columns, contrary to the shared-column rule, and unnecessarily push the menu left. Lane numbers specify positions independently of array order.
- evidence: read
- severity: low
- size: function
- cause: column allocation assumes ranges arrive in increasing lane order
- confidence: sure

## A skipped clip looks played when the lanes are closed
- where: apps/playground/src/widgets/ScoreLanes/Strips.tsx:80 (Strips)
- scenario: Close the lanes in the Groups story, where the skipped flash clip has no sampled track. The closed strip fills its natural-length polygon and brightens the portion behind the playhead as if it ran. The open lane uses a dashed outline and suppresses that fallback fill for skipped clips.
- evidence: read
- severity: medium
- size: line
- cause: collapsed fallback ignores skipped state
- confidence: sure

## Closing the lanes hides announced score marks
- where: apps/playground/src/widgets/ScoreLanes/Strips.tsx:85 (Strips)
- scenario: Open a score with an announced mark within the visible time range and close the lanes. The ruler and strips keep the same time axis, but the named mark and its line disappear even though the mark contract draws it down every lane.
- evidence: read
- severity: medium
- size: line
- cause: closed view omits the mark overlay
- confidence: sure

## Dropping a group drag outside the score still groups clips
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:118 (Lanes.onUp)
- scenario: Start a label drag and release just left of the SVG at the height of another clip. Pointer capture delivers the release, and negative x passes the label-width test, so the clips are grouped even though the drop missed the score.
- evidence: read
- severity: medium
- size: line
- cause: label drop hit testing lacks a left boundary
- confidence: sure

## Existing links detach from the moving clip during its drag preview
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:149 (Lanes.edgeAt)
- scenario: Move a clip whose end anchors another clip, or drag a linked clip's end to change its pass count. The clip bar follows the preview, while its link endpoint stays at the original edge until release. The drawn link should meet the edge of the displayed clip throughout the edit.
- evidence: read
- severity: low
- size: line
- cause: link geometry reads raw clip state while the bar reads preview state
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/Ruler.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/Strips.tsx
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 15 findings, files read: 6 -->
