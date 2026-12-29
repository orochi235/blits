## A mark collision merges a separate label that still has room
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:124 (markLabels)
- scenario: Place three ruler marks at score x coordinates 400, 419 and 420, with label widths 40, 420 and 40. The middle label flips right to [422,842]. The last label initially occupies [377,417], colliding only with the first. The first and last fit together to the left of 397, leaving the middle label clear, but the suffix splice absorbs the middle label as well.
- evidence: read
- severity: low
- fix:
- size: function
- cause: suffix removal includes noncolliding labels
- confidence: sure

## A shortened mark label can still overflow the ruler or overlap a tick
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:100 (markLabels)
- scenario: Give an announcement a long Japanese prefix followed by a long, narrow Latin suffix. The full label's measured average character width is smaller than the width of its Japanese prefix. The proportional cut can retain a prefix wider than the available room even before adding the ellipsis. The function then records the label as exactly as wide as the room, so layout uses an interval that need not contain the rendered text.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx, apps/playground/src/widgets/ScoreLanes/widths.ts
- size: function
- cause: proportional truncation with no measurement of the result
- confidence: sure

## Shortening a mark label can split an emoji
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:100 (markLabels)
- scenario: Before measurement, a ruler announcement with 159 ASCII characters followed by an emoji and six more ASCII characters is truncated to 160 UTF-16 code units for the 1000-unit ruler. That leaves the emoji's leading surrogate by itself, producing a replacement glyph before the ellipsis. The shortening should keep whole characters.
- evidence: read
- severity: low
- fix:
- size: line
- cause: truncation at UTF-16 code-unit boundaries
- confidence: sure

## A member loses its group's fade when both are anchored to end together
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:295 (clipPolygon)
- scenario: Give a looping voice and its owner independent end anchors at 600 ms and 200 ms linear fade-outs. At 500 ms both fades are halfway down. The engine multiplies them to one-quarter weight, but the clip polygon shows half height because its own anchored end and the owner's cut have equal time and fade. The same loss occurs when the owner's fade is shorter but ends together with the voice's.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/score.ts, apps/playground/src/widgets/ScoreLanes/index.ts
- size: design
- cause: equal-time owner cuts and the voice's own end share a record
- confidence: sure

## A nested clip drops overlapping fade-outs of its other owners
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:295 (clipPolygon)
- scenario: Anchor an outer owner to end at 1000 ms with a 400 ms linear fade-out and its nested owner to end at 900 ms with a 200 ms linear fade-out. A looping member's outline at 800 ms shows one-half height from the inner owner alone. Both owners are halfway through independent fades there, so their product is one-quarter. The engine's owner weight folds both and the clip geometry receives only the earliest cut from cutUnder.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/scoreHeaders.ts, apps/playground/src/blits/score.ts, apps/playground/src/widgets/ScoreLanes/index.ts
- size: design
- cause: one owner envelope represents the entire owner chain
- confidence: sure

## A group that starts after its owner has ended gets a visible bar
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:206 (headerExtent)
- scenario: An owner ends at 600 ms and its nested group is placed to start at 900 ms in a 2000 ms score. When timing has a placed start but no shown stretch, headerOf falls back to the nested start for entry, clamps the end to the owner, and leaves the row placed. The four-unit width floor fabricates a selectable, linkable bar at 900 ms for a group with no extent. The width floor should preserve genuine instantaneous groups.
- evidence: read
- severity: low
- fix:
- size: function
- cause: minimum display width also applies to inverted extents
- confidence: likely

## Dragging an open loop's arrow to the right never sets an end
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:165 (editAt)
- scenario: Set an ordinary voice at 0 to loop every 1000 ms on a 4000 ms score. Drag its arrow right by 1000 ms worth of pixels and release. The README describes snapping to the nearest pass in either direction, which here is five passes. The gesture passes the viewport end as the edit limit, and endEdit starts from the clipped endpoint and rejects every finite stop as smaller than the existing infinite pass count. No edit is emitted.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/drag.ts
- size: function
- cause: the finite-end direction filter and viewport limit also govern an infinite pass count
- confidence: sure

## An Alt-link drop can miss the visible edge of a score bar
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:179 (onUp)
- scenario: On a selected clip with no fades, release a link over the outer half of the body's visible outline along the top, within the same lane. SVG paints the outline on both sides of the polygon edge and its painted stroke can receive a press. The release hit test checks only the fill polygon and its mathematical edge, so it silently rejects the drop over the visible stroke.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: link hit geometry omits the painted stroke
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/gesture.ts

<!-- done: 8 findings, files read: 2 -->
