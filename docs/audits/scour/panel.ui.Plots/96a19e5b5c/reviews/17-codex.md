## The plan shades elapsed time as upcoming during reverse playback
- where: packages/panel/src/ui/Plan.tsx:63 (Plan)
- scenario: Run a mix backward from 5 s with a reachable mark at 4 s and a previously passed mark at 6 s. The plan calls the right-hand span “ahead” and shades the 6 s mark, while the upcoming 4 s mark is on the unshaded side.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Plots.tsx, packages/panel/src/ui/Panel.tsx
- size: design
- cause: ahead geometry assumes increasing mix time
- confidence: sure

## A canceled cue adds a blank bar row to a track
- where: packages/panel/src/ui/Plan.tsx:48 (Plan)
- scenario: On one track, let A play from 0 to 2 s and cancel a pending cue at 0.5 s before it starts. The cancellation draws only ticks, but it adds 8 px to the lane because A occupies the first bar row. Only visible bars should contribute to the number of bar rows.
- evidence: read
- severity: low
- fix:
- size: function
- cause: row allocation includes spans with no drawable bar
- confidence: sure

## A gridded plot can drop a mark the agent sent within its lookahead
- where: packages/panel/src/ui/Plots.tsx:51 (Plots)
- scenario: At raw mix time 10,050 ms on a 100 ms grid, schedule a mark at 40,025 ms. The agent includes it within 30 s of raw time. The plots use the sampled playhead of 10,000 ms to cap the axis at 40,000 ms, and Plan filters out the mark. The lookahead window should use the same clock reading as mark collection while the playhead still shows the sampled time.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Panel.tsx, packages/panel/src/ui/lanes.ts
- size: function
- cause: lookahead cap is measured from the sampled clock
- confidence: sure

## Color strips erase reverse-ordered samples
- where: packages/panel/src/ui/ColorStrip.tsx:57 (cellsOf)
- scenario: Pass the exported ColorStrip three samples from reverse playback with times [200, 100, 0], distinct colors, and range [0, 200]. The first sample starts at the right edge and is skipped, the second is skipped because its successor projects to zero, and the third paints one pixel. The strip should show the recorded colors across the time axis as the numeric plot does for the same sample order.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cell generation assumes samples arrive in increasing mix time
- confidence: sure

## Cropped plots draw an off-screen playhead at an in-range time
- where: packages/panel/src/ui/ChannelPlot.tsx:51 (ChannelPlot)
- scenario: In the playground's ChannelPlot story, turn on the fixed span, set From to 500 ms and To to 1000 ms, and keep the playhead at 1500 ms. The chart draws the usual playhead line at 1000 ms, precisely as if the playhead were at that time. ColorStrip also uses the same line for the boundary and for an off-screen playhead. Hide the line or use a distinct off-screen indicator.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/ColorStrip.tsx
- size: function
- cause: playhead coordinates are clamped without exposing the off-screen state
- confidence: sure

## Files read

packages/panel/src/ui/ChannelPlot.tsx
packages/panel/src/ui/ColorStrip.tsx
packages/panel/src/ui/Plan.tsx
packages/panel/src/ui/Plots.tsx
packages/panel/src/ui/hue.ts
packages/panel/src/ui/lanes.ts
packages/panel/src/ui/path.ts

<!-- done: 5 findings, files read: 7 -->
