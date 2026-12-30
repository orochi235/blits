## A group that ended before the score still gets a bar and accepts link drops
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:203 (headerExtent)
- scenario: A group starts at -1000 ms and ends at -100 ms. The header clamps its start to zero before adding its four-unit minimum, so it draws at the beginning of the score and can receive an Alt-drag link there. A group wholly outside the score has no visible bar to drop on.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: minimum display width applied after clipping the start
- confidence: sure

## A narrow header bar delays its fade past the group's actual end
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:206 (headerExtent)
- scenario: On a 30-second score with 860 units of time axis, a group from 1000 to 1100 ms with a 50 ms fade gets a minimum-width bar through about 1140 ms. The polygon stays at full height through about 1090 ms and fades to 1140 ms, although the group fades from 1050 to 1100 ms.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: padded drawing end reused as fade end
- confidence: sure

## Truncating a mark label can leave it wider than the available space
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:100 (markLabels)
- scenario: On a 100-unit time axis, give a lane an inner mark whose name starts with a run of wide W characters and finishes with a much longer run of narrow i characters. Sizing the label by its measured average character width keeps too many of the wide characters. Layout then assumes the ellipsized text is exactly 100 units wide, so the rendered text spills outside the time axis.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ScoreLanes/widths.ts, apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: function
- cause: truncated prefix sized by full-label average
- confidence: sure

## Merging two mark labels also absorbs a third label that fits on its own
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:122 (markLabels)
- scenario: On the ruler, place marks at score x=200, 210, and 211, with measured label widths 20, 220, and 30. The first and third labels overlap to the left of their marks. The middle label fits to the right at [213, 433]. The first and third names fit together before x=197, but the splice takes the middle label too, making all three names move into one long label.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: merging the entire suffix from the first collision
- confidence: sure

## Interleaved duplicate marks can appear twice in a ruler label
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:118 (markLabels)
- scenario: In the announced marks editor, enter three marks at the same time in order: a short name, a name too wide to fit to the left, and the same short name. When the short name fits to the left and the long one fits to the right, the last-output check misses the duplicate. The third mark then merges with the first and prints the short name twice, although the ruler draws just one corresponding line.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: duplicate detection limited to the last placed label
- confidence: sure

## A header's midpoint picks different link edges on press and drop
- where: apps/playground/src/widgets/ScoreLanes/gesture.ts:124 (useGesture)
- scenario: On a finite header spanning 1000 to 3000 ms, Alt-press at 2000 ms to start a link, then try using the same point as a link destination. The press chooses start and the drop chooses end, so the same point on the same bar stands for different anchors.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: opposite midpoint tie breaks
- confidence: sure

## Long ruler tick labels can overlap away from the endpoint
- where: apps/playground/src/widgets/ScoreLanes/geometry.ts:151 (clearTicks)
- scenario: A 12000-second score using a 724-unit time axis gets ticks 600 seconds apart, or 36.2 score units. With the built-in estimated widths, 10200s and 10800s each take 37.2 units and overlap. Neither is the final tick, so both survive the collision pass.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: tick-to-tick collision checks limited to the final right-aligned label
- confidence: sure

## Files read

apps/playground/src/widgets/ScoreLanes/geometry.ts
apps/playground/src/widgets/ScoreLanes/gesture.ts

<!-- done: 7 findings, files read: 2 -->
