## Future voices outside the chart produce arrows on visible tracks
- where: packages/panel/src/ui/Plan.tsx:119 (LaneRow)
- scenario: A track has a visible voice and another voice scheduled to start past the right edge with an end even later. The visible voice keeps the row, so the future voice also reaches SpanBar. Its start clamps to the right edge and its arrow protrudes six pixels beyond it, suggesting a continuation of a voice that has yet to enter the chart. Only spans intersecting the window should produce glyphs.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: visibility checked per lane only
- confidence: sure

## Labels for adjacent voices on the same track overlap
- where: packages/panel/src/ui/Plan.tsx:159 (SpanBar)
- scenario: One voice ends at the same instant the next voice on its track starts. Each SpanBar independently shows its respective end or start label at the same x and y, and the upper tick masks the tooltip of the one beneath it. Coincident marks across the lane should receive the same grouping and label collision handling as marks within one voice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tick grouping and spacing reset for every voice
- confidence: sure

## Undefined samples lose to older colors in the same pixel
- where: packages/panel/src/ui/ColorStrip.tsx:53 (cellsOf)
- scenario: A red sample at x=10.1 is followed by an undefined color sample at x=10.9 and the next color arrives at x=12. The strip paints pixel 10 red because the undefined sample skips overlap resolution. The latest sample in that pixel should win and leave the checkerboard visible.
- evidence: read
- severity: low
- fix:
- size: function
- cause: gaps bypass pixel ownership
- confidence: sure

## An open voice starting at the final mark has its arrow outside the time axis
- where: packages/panel/src/ui/Plan.tsx:142 (SpanBar)
- scenario: An indefinite voice starts 5 seconds ahead and is the furthest mark. The shared axis ends at that start, so x0 is 320 on a default plot. The arrow runs from x=320 to x=326, entirely outside the time axis, and the start tick obscures its base. Its continuation glyph should fit at the chart boundary.
- evidence: read
- severity: low
- fix:
- size: line
- cause: arrow start can exceed the last in-bounds arrow position
- confidence: sure

## Historical weight lines lose names that the plan still has
- where: packages/panel/src/ui/Plots.tsx:19 (weightSeriesFor)
- scenario: A named voice finishes while its weight samples and named end mark remain in the panel window. Once the live voice list drops its handle, the same line's tooltip changes to a numeric ID, even though the plan still identifies it by name. The historical line should keep that name while the panel has it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: weight labels resolve names only from current handles
- confidence: sure

## Large finite channel values can disappear from the numeric plot
- where: packages/panel/src/ui/path.ts:25 (rangeOf)
- scenario: A numeric series has two finite values of 1e301. The axis centers near 1e300 after range clamping, but ChannelPlot passes the original 1e301 values to the projection. Both points land far outside the clip rectangle and the plot is empty. The axis and projection should agree on the plotted values.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/ChannelPlot.tsx
- size: function
- cause: saturation applied only to the axis bounds
- confidence: sure

## A color sample just before the visible range can paint its first pixel
- where: packages/panel/src/ui/ColorStrip.tsx:52 (cellsOf)
- scenario: With range [100, 420] and width 320, the only sample is red at 99.5 ms. It projects to x=-0.5, but the synthetic next position is 0.5, so the strip paints pixel zero red even though the requested range excludes the sample. The final-sample pixel should appear when the sample itself is in range.
- evidence: read
- severity: low
- fix:
- size: line
- cause: terminal pixel extension precedes range checking
- confidence: sure

## Files read

packages/panel/src/ui/ChannelPlot.tsx
packages/panel/src/ui/ColorStrip.tsx
packages/panel/src/ui/Plan.tsx
packages/panel/src/ui/Plots.tsx
packages/panel/src/ui/hue.ts
packages/panel/src/ui/lanes.ts
packages/panel/src/ui/panel.css
packages/panel/src/ui/path.ts
packages/panel/src/ui/time.ts

<!-- done: 7 findings, files read: 9 -->
