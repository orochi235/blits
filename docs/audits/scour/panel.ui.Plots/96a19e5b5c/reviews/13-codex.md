## Partially pulled channels are incorrectly labeled “read, not shown”
- where: packages/panel/src/ui/Plots.tsx:60 (Plots)
- scenario: An app uses pull to render a subject's position but does not pull its color. The panel's sampleOf fills in the missing color with e.read and sets the sample-wide read flag. Plots applies the suffix to position as well as color, although position came from the host's pull and was shown.
- evidence: read
- severity: medium
- fix: packages/panel/src/samples.ts, packages/panel/src/protocol.ts, packages/panel/src/store.ts
- size: design
- cause: sample-wide provenance applied to each channel
- confidence: sure

## A sample whose interval starts at the right edge can overwrite an in-range color
- where: packages/panel/src/ui/ColorStrip.tsx:57 (cellsOf)
- scenario: Pass times [0, 100, 200], colors red, green, blue, and a displayed range of [0, 100]. The nonfinal green sample starts exactly at the right edge, but its starting pixel is clamped to width - 1. It takes the final pixel from red, even though its entire sample interval lies outside the displayed pixels. The special right-edge pixel applies to the final sample.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unconditional right-edge last-pixel reservation
- confidence: sure

## The plan shows a canceled cue as playing before its cancellation
- where: packages/panel/src/ui/lanes.ts:66 (lanesOf)
- scenario: Cue a voice for the future and drop it before it starts, then inspect its retained end mark with history in range. The engine's listedMarkOf suppresses its start while still allowing its end through. lanesOf treats the missing start as an earlier, unlisted start and draws a bar from the left edge to cancellation, even though the voice never ran.
- evidence: read
- severity: medium
- fix: packages/panel/src/marks.ts, packages/panel/src/protocol.ts
- size: design
- cause: missing start conflates a clipped start with a canceled cue
- confidence: sure

## An offscreen continuation arrow can begin before the voice starts
- where: packages/panel/src/ui/Plan.tsx:195 (SpanBar)
- scenario: On the default 320 px plot, a voice starts at x=318 and has no known end. Its start tick lands at 318 but the continuation triangle is filled from x=314, painting the voice on the plan before its start. This also occurs when the start is the furthest mark and lands exactly at the right edge.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed arrow width ignores the visible span
- confidence: sure

## Files read

packages/panel/src/ui/ChannelPlot.tsx
packages/panel/src/ui/ColorStrip.tsx
packages/panel/src/ui/Plan.tsx
packages/panel/src/ui/Plots.tsx
packages/panel/src/ui/hue.ts
packages/panel/src/ui/lanes.ts
packages/panel/src/ui/path.ts

<!-- done: 4 findings, files read: 7 -->
