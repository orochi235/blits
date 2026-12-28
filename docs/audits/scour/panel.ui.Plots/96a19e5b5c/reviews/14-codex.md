## ColorStrip loses samples recorded in descending time
- where: packages/panel/src/ui/ColorStrip.tsx:51 (cellsOf)
- scenario: A caller passes samples collected during reverse playback in recording order, with times [2000, 1000, 0], three different colors, and range [0, 2000]. The first sample is skipped at the right edge, the middle sample gets only one pixel because its successor projects to the left, and painting the sample at zero removes the middle cell. The strip should show the samples on the time axis instead of painting just the leftmost pixel.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Cell construction assumes increasing timestamps, an ordering the public props do not require.
- confidence: sure

## Fractional strip widths let a right-edge sample overwrite part of the previous pixel
- where: packages/panel/src/ui/ColorStrip.tsx:59 (cellsOf)
- scenario: Size a ColorStrip to a measured width of 320.5 CSS px, with one color at the left edge and a different last sample at the right edge. The last cell starts at 319.5, cutting the previous color in the middle of pixel 319. It should start at 320, the start of the final partial pixel.
- evidence: read
- severity: low
- fix:
- size: line
- cause: The cell start clamps to fractional width minus one after rounding down.
- confidence: sure

## A canceled cue can lose its visible marks when its start is outside the plot
- where: packages/panel/src/ui/lanes.ts:95 (lanesIn)
- scenario: With the older-agent format that omits unplayed, a cue has its cancellation marks at 50 and its listed start at 100. If the visible axis ends at 75, lanesIn filters the cue out because its start exceeds the right edge, even though its cancellation marks are inside. It should show those marks without drawing a voice bar.
- evidence: read
- severity: low
- fix:
- size: function
- cause: Span visibility tests only the endpoints in start-to-end order.
- confidence: sure

## Mark-only voices allocate extra bar rows on busy tracks
- where: packages/panel/src/ui/Plan.tsx:48 (Plan)
- scenario: Cancel a pending cue on a track while another voice on that track is playing. The canceled cue has a zero-length span, so SpanBar draws nothing, but the occupied row makes the allocator reserve an extra eight pixels and move the track's tick labels down. The cancellation should get its tick without taking a bar row.
- evidence: read
- severity: low
- fix:
- size: function
- cause: Row assignment includes spans that have no visible bar.
- confidence: sure

## The plan shades and labels the wrong side as ahead during reverse playback
- where: packages/panel/src/ui/Plan.tsx:64 (Plan)
- scenario: Run a mix backward at 5000 ms with an upcoming mark at 4000 ms. The axis includes the upcoming mark to the left, but the "ahead" shading starts at the playhead and goes right into higher mix times. Its duration likewise counts toward the higher endpoint. On this backward leg, the upcoming mark belongs in the shaded region and the duration should be measured toward the lower endpoint.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Plots.tsx, packages/panel/src/ui/Panel.tsx, packages/panel/src/agent.ts, packages/panel/src/protocol.ts
- size: design
- cause: The plan assumes increasing mix time and receives no playback direction.
- confidence: sure

## A live plot can keep naming a trace that moved away from the pointer
- where: packages/panel/src/ui/ChannelPlot.tsx:64 (ChannelPlot)
- scenario: Hold the pointer over a coincident pair of voice-weight traces while the mix keeps sampling. As one trace moves away and the other stays under the pointer, the latter retains the combined title because its id remains in under and the hit list is only refreshed on pointer movement or cleared when leaving the whole group. The title should describe the traces under the stationary pointer after the redraw.
- evidence: read
- severity: low
- fix:
- size: function
- cause: Hover membership is cached across geometry changes.
- confidence: sure

## Files read

packages/panel/src/ui/ChannelPlot.tsx
packages/panel/src/ui/ColorStrip.tsx
packages/panel/src/ui/Plan.tsx
packages/panel/src/ui/Plots.tsx
packages/panel/src/ui/hue.ts
packages/panel/src/ui/lanes.ts
packages/panel/src/ui/path.ts

<!-- done: 6 findings, files read: 7 -->
