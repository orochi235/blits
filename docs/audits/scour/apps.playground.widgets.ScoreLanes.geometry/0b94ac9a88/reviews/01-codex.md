## Cropped announcements can extend past the edge of the score
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:100 (markLabels)
- scenario: Give the score an announcement with a long run of wide letters followed by a longer run of narrow letters, as the ruler's ScoreMark input allows. When the measured label exceeds the row, the proportional character cut can retain a prefix whose rendered width alone exceeds the row. The appended ellipsis extends it farther, but placement and tick suppression use the row width as if the text fit. The rendered prefix and ellipsis should fit the space reserved for them.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/widths.ts, apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: function
- cause: proportional character truncation of measured text
- confidence: sure

## A repeated announcement can appear twice in a merged label
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:118 (markLabels)
- scenario: On the default ruler, pass three announcements at 0 ms in the order “beat”, a name wider than the 137 units to the left of the mark, and “beat” again. The long name fits to the right and becomes the last entry. The next “beat” checks only that entry for duplicates, overlaps the first “beat”, then merges the suffix into a label containing “beat” twice. MarkLines draws only one line for the repeated announcement and the label should name it once.
- evidence: read
- severity: low
- fix:
- size: function
- cause: deduplication limited to the last placed cluster
- confidence: sure

## A group fade can start late when its header is widened
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:206 (headerExtent)
- scenario: In the story with a 12-second visible score, a group whose last 30 ms are a fade can be narrower than the four-unit minimum for its entire lifetime. Widening the header moves Extent.end and slopePolygon uses that value as the fade endpoint. The group can still look fully on at its real end and fade beyond it. The minimum display width should keep the group discoverable while leaving its fade anchored to its actual end.
- evidence: read
- severity: low
- fix:
- size: line
- cause: padded display endpoint reused as fade endpoint
- confidence: sure

## Resolving a mark-label collision absorbs a label that never overlapped
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:124 (markLabels)
- scenario: On the default ruler, put three announcements at score x positions 140, 145 and 150. Use “beat” for the first, a name too wide for the 142 units to the left of the second, and “count” for the third. The middle name flips right and starts at 148, clear of the two short names. The other names overlap on the left, but resolving that collision removes the entire suffix of placed labels and pulls in the middle name too. The middle name should stay separate when the merged short names also fit to its left.
- evidence: read
- severity: low
- fix:
- size: function
- cause: removing a suffix instead of the intersecting cluster
- confidence: sure

## Starting and dropping a link at the same header midpoint choose different edges
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:124 (useGesture)
- scenario: In the open score, use a finite group with an unfaded bar spanning 1 to 3 seconds. Alt-press the header at 2 seconds to start a link and the drag takes its start. Drop a link from another row at that same point and the drag takes its end. The two interactions use the same visible bar and should resolve an exact tie the same way.
- evidence: read
- severity: low
- fix:
- size: line
- cause: strict comparison on press and inclusive comparison on release
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/gesture.ts

<!-- done: 5 findings, files read: 2 -->
