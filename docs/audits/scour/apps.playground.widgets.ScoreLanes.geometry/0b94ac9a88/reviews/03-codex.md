## A collision merges intervening mark labels that have room of their own
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:124 (markLabels)
- scenario: On the ruler, put marks at x=200, 205 and 206 with label widths 10, 210 and 20 respectively. The middle label flips to the right, occupying x=208–418. The last label overlaps the first on the left. The first and last can fit together to the left of x=197, clear of the middle label, but the ruler combines all three names into one label.
- evidence: read
- severity: low
- fix:
- size: function
- cause: collision removal takes the entire suffix of the label list
- confidence: sure

## Truncated mark labels can overflow their reserved space
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:99 (markLabels)
- scenario: In the playground's announcement editor, enter a label with a run of wide W characters followed by a run of narrow i characters in a proportional font. When the label exceeds the ruler width, truncation by the original average character width keeps too many of the wide characters. The resulting text can still exceed the entire ruler even though the collision bounds say it fits.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/widths.ts
- size: function
- cause: truncated text is sized using the average width of the original text
- confidence: sure

## Duplicate announcements can reappear in a merged ruler label
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:118 (markLabels)
- scenario: In the announcement editor, add three marks at time zero in this order: "Go", a name wider than 137 score units, then "Go" again. In the default layout the first fits to the left and the second flips to the right. The duplicate check only sees the second label. Processing the third mark collides with the first and produces a combined label that repeats "Go", even though the identical pair shares one mark line.
- evidence: read
- severity: low
- fix:
- size: line
- cause: duplicate detection only examines the last label group
- confidence: sure

## The minimum header width delays the displayed fade-out
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:206 (headerExtent)
- scenario: In a 60-second score, a group visible from 1,000 ms through 1,200 ms with a 100 ms fade-out has a natural width of about 2.87 score units. The four-unit minimum makes its display end about 1,279 ms. With no separate fade endpoint supplied, the drawn fade starts around 1,179 ms instead of 1,100 ms and the group still has visible weight after it has ended.
- evidence: read
- severity: low
- fix:
- size: line
- cause: minimum display width also extends the time used to place the fade
- confidence: sure

## Dropping a link on a clip's visible outline can miss the clip
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:179 (useGesture)
- scenario: Alt-drag a link onto the outer half of the target clip's bottom outline. The clip's SVG polygon has a centered stroke, which can receive a pointer press in that strip, but link drop tests only the polygon fill and its mathematical boundary. Releasing on the painted stroke therefore produces no link.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: link hit testing omits the target stroke
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/gesture.ts

<!-- done: 5 findings, files read: 2 -->
