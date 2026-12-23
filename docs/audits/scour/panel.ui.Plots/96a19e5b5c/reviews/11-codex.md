## A partial pull labels displayed channels as “read, not shown”
- where: packages/panel/src/ui/Plots.tsx:60 (Plots)
- scenario: Pull one channel of a picked subject while another channel is available only by reading. sampleOf merges both, keeping the pulled channel's shown value and setting the sample-wide read flag. Plots then labels the pulled channel “read, not shown” along with the read-only channel, and applies the same label to the independent voice weights.
- evidence: read
- severity: medium
- fix: packages/panel/src/samples.ts, packages/panel/src/protocol.ts, packages/panel/src/store.ts
- size: design
- cause: sample-wide provenance applied to every plotted series
- confidence: sure

## A continuation arrow paints before its voice starts
- where: packages/panel/src/ui/Plan.tsx:196 (SpanBar)
- scenario: On a 320 px plan spanning 0 to 2000 ms, cue a looping voice at 1990 ms. Its start projects to 318.4 px, but the bar is suppressed and the fixed-width arrow starts at 314 px, making the voice appear to start at 1962.5 ms. Fit the arrow inside the visible portion of the voice's span.
- evidence: read
- severity: low
- fix:
- size: line
- cause: arrow width ignores the visible span length
- confidence: sure

## Two voices on one track lose their individual colors in the plan
- where: packages/panel/src/ui/Plan.tsx:162 (LaneRow)
- scenario: Cue voices 1 and 2 on the same track so both contribute to the picked subject. The weight plot uses hues 67 and 134, but the plan draws both voice bars with the single hue of whichever voice created the lane. A reader matching a plan bar to its weight trace by voice color gets the wrong correspondence.
- evidence: read
- severity: low
- fix:
- size: line
- cause: track hue reused for voice bars
- confidence: sure

## Files read

packages/panel/src/ui/ChannelPlot.tsx
packages/panel/src/ui/ColorStrip.tsx
packages/panel/src/ui/Plan.tsx
packages/panel/src/ui/Plots.tsx
packages/panel/src/ui/hue.ts
packages/panel/src/ui/lanes.ts
packages/panel/src/ui/path.ts

<!-- done: 3 findings, files read: 7 -->
