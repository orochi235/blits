## Merging two inner mark labels also merges an intervening label that has room
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:124 (markLabels)
- scenario: With inner-mark room 140–1000 and gap 2, marks at SVG x=800, 957 and 960 with label widths 20, 20 and 160 initially place their labels at [802,822], [959,979] and [798,958]. The third collides only with the first. The splice takes both earlier labels, yielding one combined label. A combined first and third label fits before x=798, leaving the middle label in its own position.
- evidence: read
- severity: low
- size: function
- cause: collision removal splices the entire suffix
- confidence: sure

## Truncating a mark by average character width can still draw it outside the score
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:100 (markLabels)
- scenario: Enter a long announced name in AnnouncedFields with a run of wide W characters followed by a longer run of narrow i characters. The full name's measured average is much narrower than its prefix. When the label is too wide, the proportional slice can retain a prefix wider than the available row even before adding the ellipsis. Geometry claims the text occupies exactly the available width, while the rendered name still runs past the SVG edge.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx, apps/playground/src/widgets/ScoreLanes/widths.ts
- size: design
- cause: truncation uses whole-label average and never measures the rendered prefix
- confidence: sure

## Matching group and clip fades draw only one of the two weight ramps
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:295 (clipPolygon)
- scenario: Set a clip's own end and its enclosing group's end to the same anchored time, with each fading over the final 400 ms. At the midpoint each weight is 0.5, so the clip polygon should be at 0.25 height. The score stores the group fade together with the clip cut, and the equal times and equal lengths are treated as a single 0.5 ramp. An identical clip with no enclosing fade legitimately has a single ramp, so the data needs to distinguish the two cases.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/blits/score.ts
- size: design
- cause: group fade and own cut share a representation
- confidence: sure

## A minimum-width header moves the fade away from the group's actual end
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:201 (headerExtent)
- scenario: On a 60-second score with the default label width, give a short group a 200 ms extent and a 100 ms fade-out. Four score units are about 279 ms. The extent pads the end to about 279 ms and supplies no separate fade endpoint, so the header is still about 79% high at the group's actual end. The fade should finish at 200 ms, even if the group needs a minimum-width marker.
- evidence: read
- severity: low
- size: function
- cause: minimum-width display end doubles as fade endpoint
- confidence: sure

## The midpoint of a finite header selects different edges for starting and landing a link
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:124 (beginHeaderLink), apps/playground/src/widgets/ScoreLanes/gesture.ts:184 (onUp)
- scenario: For a flat finite header drawn from 1000 to 3000 ms, Alt-press at 2000 ms and it starts a link from the header's start. Drop a link at the same point and it targets the header's end. The two nearer-edge decisions should break a tie the same way.
- evidence: read
- severity: low
- size: line
- cause: strict comparison at the source and inclusive comparison at the target
- confidence: sure

## Releasing a link on the visible outline of a clip can miss
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:179 (onUp)
- scenario: Alt-drag a link onto the outer half of another clip's visible top stroke, halfway along its full-height section. SVG treats that painted stroke as part of the polygon for a press, but the drop test only accepts the polygon interior and its centerline edges. The editor silently discards the link even though the pointer is on the drawn outline.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: drop hit testing ignores SVG stroke geometry
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/gesture.ts

<!-- done: 6 findings, files read: 2 -->
