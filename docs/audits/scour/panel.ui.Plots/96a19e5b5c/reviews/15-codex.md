## The plan shades the wrong side of the playhead in reverse
- where: packages/panel/src/ui/Plan.tsx:64 (Plan)
- scenario: At mix time 1000 with rate -1, announce a mark for host time 1020 as in packages/panel/test/marks.test.ts. The engine places it at mix time 980. The mark appears to the left of the playhead, while the plan shades only the right and calls those 2000 ms ahead. The upcoming side should follow the running clock.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Plots.tsx, packages/panel/src/ui/Panel.tsx
- size: design
- cause: playback direction is absent from the plan's inputs
- confidence: sure

## A cue that will never play adds an empty bar row to its track
- where: packages/panel/src/ui/Plan.tsx:48 (Plan)
- scenario: Put a looping voice and a pending voice on the same track, then cancel the pending voice before it starts, with both its scheduled start and earlier cancellation still on the axis. The loop occupies the first row, and the canceled voice reserves a second row and increases the lane height even though SpanBar draws nothing for it. Its marks should remain visible without reserving space for a bar.
- evidence: read
- severity: low
- fix:
- size: function
- cause: row allocation includes spans with no drawable bar
- confidence: sure

## The playhead can completely cover the newest color sample
- where: packages/panel/src/ui/ColorStrip.tsx:133 (ColorStrip)
- scenario: Draw a strip 320 units wide over [0, 640], with the latest sample and playhead at 321. The sample is painted in [160, 161], and the 1-unit playhead is centered at 160.5 and painted over that exact interval. A just-changed color and its layer colors disappear behind the playhead until another sample arrives. The latest swatch should be visible while the playhead is on it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the playhead is painted over the full width reserved for the last sample
- confidence: sure

## A stationary pointer can leave outdated series names in the tooltip
- where: packages/panel/src/ui/ChannelPlot.tsx:90 (ChannelPlot)
- scenario: In the live weight plot, move onto two overlapping lines so their titles list both voices. Keep the mouse still while the next samples and advancing time range move one stroke away and leave the other stroke under the pointer. The shared title still lists both voices because the group receives neither a move nor a leave. The remaining stroke should name only the voice currently under the pointer.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hover membership is cached across geometry changes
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
