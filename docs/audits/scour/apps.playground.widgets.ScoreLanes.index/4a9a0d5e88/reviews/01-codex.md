## The ruler clips its last label when the duration lands on a tick
- where: apps/playground/src/widgets/ScoreLanes/Ruler.tsx:45 (Ruler)
- scenario: With the default label width and a 5000 ms score, the 5s label starts at x=1003 beyond the 1000-unit SVG, so the endpoint label disappears.
- evidence: read
- severity: low
- fix:
- size: line
- cause: Every tick label is offset to the right
- confidence: sure

## Clip drags commit the last preview instead of the release position
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:120 (onUp)
- scenario: Drag a clip to a position that generates a preview, then release farther along before another pointermove is delivered. The clip moves to the earlier position. An up event with a changed position and no delivered move produces no edit at all.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Release ignores its coordinates for clip edits
- confidence: sure

## A second pointer can hijack a score gesture
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:88 (onMove)
- scenario: Hold a clip with one finger and move or release a second finger over the score. The second finger can update or commit the first finger's edit. On the collapsed score either finger can also interrupt the other's scrub by lifting.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: design
- cause: Gesture state does not store or check the captured pointer ID
- confidence: sure

## The loop-end button cannot end a loop on pointer activation
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:120 (onUp)
- scenario: Click the arrow labeled “end [clip]'s loop” without moving. No preview exists, so the loop continues. Activating the same button by Enter invokes the end edit and sets finite passes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: The pointer path requires a drag preview for an action exposed as a button
- confidence: sure

## Keyboard pass edits skip valid stops
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:139 (keyEdit)
- scenario: On a clip with stops [1, 1.25, 1.5], press ArrowRight on the end handle at 1 pass. The edit adds one whole pass and snaps to 1.5, so the user cannot land on 1.25 by stepping right or left.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/drag.ts
- size: function
- cause: Keyboard steps use pass duration instead of adjacent allowed stops
- confidence: sure

## Link endpoints stay behind while a clip is dragged
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:149 (edgeAt)
- scenario: Drag a movable clip that serves as an anchor for another clip. Its outline moves in the preview, but the dependency line stays attached to the old time until release.
- evidence: read
- severity: low
- fix:
- size: function
- cause: Link geometry reads the raw clip instead of its preview
- confidence: sure

## Group drops can fire outside the score
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:118 (onUp)
- scenario: Drag a clip label left out of the SVG and release level with a different clip. Pointer capture delivers the release and the negative x passes the label check, so a group edit fires despite the pointer being outside the label column.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Group hit testing omits the column's left boundary
- confidence: sure

## Secondary mouse buttons start score edits
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:68 (capture)
- scenario: Press the right mouse button on a clip and move the mouse before release. The score captures the pointer and can move the clip during a context-menu gesture. Right-clicking the collapsed score immediately scrubs it as well.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: function
- cause: Pointer-down handlers accept secondary mouse buttons
- confidence: sure

## Scrubbing omits the pointer's release position
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:96 (onUp)
- scenario: Start scrubbing and release after moving farther than the last delivered pointermove. The score leaves the playhead behind the release point in either view.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: function
- cause: Scrubbing handles down and move but omits up
- confidence: sure

## Collapsing the score hides announced marks
- where: apps/playground/src/widgets/ScoreLanes/Strips.tsx:58 (Strips)
- scenario: Load a score with an announced mark at 1.5 s and collapse the lanes. Both the mark's ruler label and its line disappear even though the score still has a ruler and a strip for each lane, and the mark is documented as drawn down every lane.
- evidence: read
- severity: low
- fix:
- size: function
- cause: The collapsed view never renders the marks prop
- confidence: sure

## Announced labels can overprint the ruler's seconds
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:310 (Lanes)
- scenario: On a six-second score using the default label width, announce a mark at 1100 ms with label “start”. Its label is right-aligned at about x=295 on the same baseline as the 1s tick starting at x=286, and the text overlaps the seconds.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx, apps/playground/src/widgets/ScoreLanes/Ruler.tsx
- size: design
- cause: Two sets of labels use the same baseline without coordinating placement
- confidence: sure

## The visible end handle drags from the hidden natural end
- where: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx:94 (onMove)
- scenario: A five-second view shows a clip with ten one-second passes. Its end handle is drawn at 5 s. Dragging the handle left to 4 s commits nine passes, so the handle remains at 5 s instead of following the drag into view.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/drag.ts
- size: function
- cause: End edits apply pointer displacement to the natural end even when the handle is clipped
- confidence: sure

## A viewport ending during fade-in produces a polygon that doubles back
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:69 (slopePolygon)
- scenario: A clip starts at 4500 ms, fades in for 1000 ms and is viewed through 5000 ms. The polygon reaches full height at 5500 ms, then runs back to full height at 5000 ms. This creates a crossing outline instead of closing at half height at the viewport edge.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: The viewport clips the end and fade-out but leaves the fade-in vertex beyond it
- confidence: sure

## A group cut can draw a clip before it starts
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:79 (clipPolygon)
- scenario: A clip planned for 3000 ms belongs to a group cut at 2000 ms. The generated polygon runs backward from the start to the cut and fills part of the 2000–3000 ms interval, even though the clip has no visible active interval.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Polygon construction assumes the effective end follows the start
- confidence: sure

## Group fade can make a clip outline cross itself
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:82 (clipPolygon)
- scenario: A clip starts at 0 with an 800 ms fade-in, and its group cuts it at 1000 ms with a 500 ms fade. The polygon runs up to full height at 800 ms, backwards to 500 ms, then down to the cut. The two slopes cross and display a spurious lobe during the overlap.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Independent fade vertices are joined as though the fade intervals cannot overlap
- confidence: sure

## Nonoverlapping brackets use separate columns when clips arrive out of lane order
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:130 (groupBrackets)
- scenario: Pass clips for a group in lanes 4 and 5 first, followed by a group in lanes 0 and 1. The second bracket uses a new column even though the spans are disjoint. This consumes label and menu space despite the documented sharing rule.
- evidence: read
- severity: low
- fix:
- size: function
- cause: Column reuse only checks intervals after the most recently assigned end
- confidence: sure

## A label column wider than the score removes the entire ruler
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:38 (rulerTicks)
- scenario: Pass labelWidth=1050 on a 5000 ms score. The ruler rectangle has a negative width, and the tick-step calculation produces negative zero and therefore an empty tick array. The score exposes a ruler slider with no visible pointer target.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx, apps/playground/src/widgets/ScoreLanes/Strips.tsx
- size: function
- cause: Tick spacing uses a raw span while the scale uses a positive minimum
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/Ruler.tsx
apps/playground/src/widgets/ScoreLanes/ScoreLanes.tsx
apps/playground/src/widgets/ScoreLanes/Strips.tsx
apps/playground/src/widgets/ScoreLanes/drag.ts
apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/index.ts

<!-- done: 17 findings, files read: 6 -->
