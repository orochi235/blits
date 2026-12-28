## The plan shades the wrong side of the playhead during reverse playback
- where: packages/panel/src/ui/Plan.tsx:64 (Plan)
- scenario: Use the reverse playback sequence in packages/panel/test/marks.test.ts, where the mix is at 1000 ms and the next announced marks are at 990 and 980 ms → the plan shades only times above 1000 ms and labels that interval “ahead”, while both upcoming marks are on the unshaded side.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Plots.tsx, packages/panel/src/ui/Panel.tsx
- size: design
- cause: ahead is inferred solely from increasing mix time
- confidence: sure

## Canceled cues reserve bar rows even when they draw no bar
- where: packages/panel/src/ui/Plan.tsx:48 (Plan)
- scenario: Put a long-playing voice and a cue canceled before it starts on one track. If the long voice is still playing at the canceled cue's scheduled start, the allocator gives the canceled cue a second row even though SpanBar returns null for its empty or reversed interval. The lane grows by 8 px for a bar it never draws.
- evidence: read
- severity: low
- fix:
- size: function
- cause: row allocation includes spans with no drawable interval
- confidence: sure

## The combined hover title goes stale while sampled traces move under a stationary pointer
- where: packages/panel/src/ui/ChannelPlot.tsx:55 (ChannelPlot)
- scenario: Hover two overlapping weight traces in the live panel and hold the pointer still while sampling moves one of the traces away from the pointer → the other trace retains a title naming both because the pointer is still in the group and the hit list is only refreshed by pointer movement.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hover membership is cached across path geometry changes
- confidence: likely

## Opaque color runs can show checkerboard seams at ordinary browser zoom levels
- where: packages/panel/src/ui/ColorStrip.tsx:125 (ColorStrip)
- scenario: Draw adjacent opaque color runs with a boundary at an odd SVG x coordinate and view the panel at 125% zoom on a 1× screen → the boundary falls inside a device pixel. The separately antialiased rectangles can each cover only part of that pixel, leaving the checkerboard visible through a strip whose samples are fully opaque.
- evidence: read
- severity: low
- fix:
- size: line
- cause: rounding to SVG units leaves fractional device pixel boundaries
- confidence: likely

## Files read
packages/panel/src/ui/ChannelPlot.tsx
packages/panel/src/ui/ColorStrip.tsx
packages/panel/src/ui/Plan.tsx
packages/panel/src/ui/Plots.tsx
packages/panel/src/ui/hue.ts
packages/panel/src/ui/lanes.ts
packages/panel/src/ui/path.ts

<!-- done: 4 findings, files read: 7 -->
