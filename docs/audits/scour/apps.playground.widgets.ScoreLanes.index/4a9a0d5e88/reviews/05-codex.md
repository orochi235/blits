## A second touch can move or finish the first touch's score edit
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:88 (Lanes)
- scenario: Drag a clip with one finger and move or lift a second finger over the SVG. Its move updates the clip preview from the second finger's coordinates, and its release can commit the edit or reset the drag while the original finger is still down.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: drag state omits the captured pointer ID
- confidence: sure

## A second touch can move or interrupt a collapsed-score scrub
- where: apps/playground/src/widgets/ScoreLanes/Strips.tsx:44 (Strips)
- scenario: Hold the collapsed score at one time and touch another time with a second finger. The second finger jumps the playhead, and lifting it clears the shared held flag so the original finger can no longer scrub.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared held flag without pointer ownership
- confidence: sure

## Clip edits commit the last preview position instead of the release position
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:120 (Lanes)
- scenario: A pointer down at one time, last move at a second time, and pointer up at a third time commits an edit for the second time. Links and grouping read the actual release position, but moving a clip or dragging a fade or end uses the stale preview.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: commit reuses move state instead of calculating the final edit
- confidence: sure

## Scrubbing can stop short of the pointer's release position
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:96 (Lanes)
- scenario: Press the ruler or collapsed strip and release at a different coordinate from the most recent delivered move. The playhead stays at the last down or move coordinate even though the user ended the scrub at another time.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: function
- cause: release never performs a final scrub
- confidence: sure

## A secondary click can select and edit the score
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:69 (Lanes)
- scenario: Right-click a clip label or body and it selects the clip and starts a captured drag. Right-click the ruler or collapsed score and it immediately seeks, as though the user pressed the primary button.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: function
- cause: pointer-down handlers accept secondary buttons
- confidence: sure

## The rightmost ruler label is clipped when the duration lands on a tick
- where: apps/playground/src/widgets/ScoreLanes/Ruler.tsx:44 (Ruler)
- scenario: Open a 5000 ms score at the default label width. The ruler includes 5000 ms, maps it to the right edge of the viewBox, and starts the label three units beyond that edge, so the final 5s label is invisible.
- evidence: read
- severity: low
- fix:
- size: line
- cause: label placement always offsets right of the tick
- confidence: sure

## The ruler can announce a slider value above its maximum
- where: apps/playground/src/widgets/ScoreLanes/Ruler.tsx:38 (Ruler)
- scenario: On a fractional 1000.6 ms score, press End. The playhead reaches 1000.6 ms but the slider exposes 1001 as the current value and 1000.6 as its maximum.
- evidence: read
- severity: low
- fix:
- size: line
- cause: only the current value is rounded
- confidence: sure

## Clip links stay behind while a drag previews a new endpoint
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:149 (Lanes)
- scenario: Drag a linked clip's end handle to add a pass. The preview moves the clip's end, but its dependency line still ends at the original position until the edit is committed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: link geometry uses the original clip instead of its preview
- confidence: sure

## Collapsing the score fills in clips that were skipped
- where: apps/playground/src/widgets/ScoreLanes/Strips.tsx:80 (Strips)
- scenario: Collapse a score containing a skipped clip without a sampled track. The expanded lane shows its natural extent as an outline, but the collapsed strip fills that extent like a clip that actually played.
- evidence: read
- severity: low
- fix:
- size: line
- cause: collapsed fallback ignores the skipped flag
- confidence: sure

## The visible bar reaches full height before a fade-in has finished
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:65 (slopePolygon)
- scenario: Set a clip to start at 1000 ms, fade in over 2000 ms, and continue past a 2000 ms score window. The polygon keeps the full-height vertex at 3000 ms but adds another full-height vertex at the window edge. The visible end should be halfway up the fade-in.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clipping interpolates fade-out only
- confidence: sure

## A clip cut before its start draws backward into the score
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:79 (clipPolygon)
- scenario: A child starts at 3000 ms under a group that ends at 2000 ms. The helper still builds a polygon whose start is at 3000 and whose end is at 2000, so the child gets a visible shape over a time range in which it never ran.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inverted visible extent is passed to the polygon builder
- confidence: sure

## A clip starting before zero can draw into the label column
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:64 (slopePolygon)
- scenario: A clip anchored before another lands at -500 ms and runs past zero. Its outline and untracked fallback are drawn from the negative start, which maps left of the label boundary. At default scale on a 6000 ms score they intrude about 72 units into the labels.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the polygon has no left-hand time clipping
- confidence: sure

## The open-loop end handle ignores how far it was dragged
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:30 (endEdit)
- scenario: Drag the right-edge arrow of an uncut open loop with a 1000 ms pass. Moving it slightly left or dragging it nearly all the way to the start both commit one pass, so the handle cannot shorten the loop to a finite multi-pass length in one gesture.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
- size: function
- cause: the open-loop branch always returns the first allowed stop
- confidence: sure

## Arrow keys skip allowed end stops
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:139 (Lanes)
- scenario: A clip exposes ascending stops of 1, 1.25, and 2 passes. From 1 pass, Right goes straight to 2, and Left from 2 goes straight to 1. The intermediate stop is selectable by pointer but unreachable by arrow keys.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/drag.ts
- size: function
- cause: keyboard end edits step by duration instead of adjacent allowed stops
- confidence: sure

## Increasing a long clip with the keyboard can shorten it
- where: apps/playground/src/widgets/ScoreLanes/drag.ts:18 (nearest)
- scenario: For an uncut clip already at 250 passes, press Right on its end handle. The requested 251 passes clamp to 200, so an increase removes 50 passes.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the snap cap can move an existing value opposite to the edit direction
- confidence: sure

## Dropping a group label outside the score can still regroup the clip
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:118 (Lanes)
- scenario: Drag a clip label, align with another lane, then take the captured pointer outside the left edge and release. A negative x still satisfies the label-column test, so the drop highlights and commits outside the score.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: hit testing checks only the label column's right boundary
- confidence: sure

## Links to missing marks appear attached to an unrelated edge
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:154 (Lanes)
- scenario: A clip references another clip's peak mark and that mark is deleted while the anchor remains. The dependency path is drawn to the target's end, falsely showing an edge dependency instead of leaving the missing mark unresolved.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: failed named-mark lookup falls back to an ordinary edge
- confidence: sure

## Disjoint group brackets use extra columns when clips arrive out of lane order
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:126 (groupBrackets)
- scenario: Supply clips for a group in lanes 8 and 9 before clips for a group in lanes 1 and 2. The groups have disjoint ranges but use different columns, shifting the clip menu left unnecessarily. Reversing the input order lets them share a column.
- evidence: read
- severity: low
- fix:
- size: function
- cause: column allocation assumes first appearance follows ascending lane order
- confidence: sure

## Files read
apps/playground/src/widgets/ScoreLanes/Ruler.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/Strips.tsx
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 18 findings, files read: 6 -->
