## A continuation arrow can start before its voice starts
- where: packages/panel/src/ui/Plan.tsx:196 (SpanBar)
- scenario: On a 320 px plan, a cue starts at x=318 and runs beyond the visible range. The bar is omitted and the arrow fills x=314–320, putting part of the cue before its start. The marker should occupy only the cue's visible interval. The same problem is exercised more sharply by the edge cue in packages/panel/test/charts.test.ts, whose arrow currently extends six pixels before its start.
- evidence: read
- severity: low
- fix: packages/panel/test/charts.test.ts
- size: line
- cause: arrow width capped by the plot width instead of the visible span
- confidence: sure

## A cue canceled before it begins is drawn as if it played
- where: packages/panel/src/ui/lanes.ts:66 (lanesOf)
- scenario: With history enabled, cue a looping voice for 100 ms and fade it at 50 ms with zero duration. The engine reports an end at 50 and deliberately omits the start, as verified in test/engine/marks/voice-marks.test.ts. The plan interprets the missing start as negative infinity and draws a bar from the left edge through 50 ms. The end tick should remain visible without a bar for a voice that never played.
- evidence: read
- severity: medium
- fix: packages/panel/src/protocol.ts, packages/panel/src/marks.ts, packages/panel/src/ui/Plan.tsx
- size: design
- cause: missing start conflates cancellation with a start outside the mark window
- confidence: sure

## Files read

packages/panel/src/ui/ChannelPlot.tsx
packages/panel/src/ui/ColorStrip.tsx
packages/panel/src/ui/Plan.tsx
packages/panel/src/ui/Plots.tsx
packages/panel/src/ui/hue.ts
packages/panel/src/ui/lanes.ts
packages/panel/src/ui/path.ts
<!-- done: 2 findings, files read: 7 -->
