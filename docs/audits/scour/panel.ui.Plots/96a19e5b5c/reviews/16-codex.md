## Overlap tooltips retain voices that move away from a stationary pointer
- where: packages/panel/src/ui/ChannelPlot.tsx:90 (ChannelPlot)
- scenario: Hover two coincident weight traces while the panel is live, then let new samples move one trace away while the other stays under the pointer. The pointer stays inside the group and no pointer move occurs, so the remaining trace's title keeps naming both voices. It should name the traces at that position in the current plot.
- evidence: read
- severity: medium
- size: function
- cause: hit testing only on pointer movement
- confidence: sure

## Fractional strip widths shift the last sample to the left of its pixel
- where: packages/panel/src/ui/ColorStrip.tsx:59 (cellsOf)
- scenario: Give the public ColorStrip a measured width of 320.5 CSS pixels. With consecutive red and blue samples projecting to x=319 and x=320.1, blue begins at 319.5 and truncates red there. Blue belongs in the partial pixel starting at 320, so red should retain the whole preceding pixel.
- evidence: read
- severity: low
- size: line
- cause: clamping the pixel index to width minus one
- confidence: sure

## Canceled cues add empty bar rows to a busy track
- where: packages/panel/src/ui/Plan.tsx:48 (Plan)
- scenario: Cue a long voice on a track, then cancel a later cue on that track before it starts. Its equal-ended span overlaps the long voice in the row allocator and adds an eight-pixel bar row. SpanBar draws nothing there, but the track grows and moves the subsequent lanes down. The canceled cue should keep its ticks without reserving a bar row.
- evidence: read
- severity: low
- size: function
- cause: row allocation includes spans that draw no bar
- confidence: sure

## Lane truncation can cut through a letter
- where: packages/panel/src/ui/Plan.tsx:142 (LaneRow)
- scenario: Put a track called "Caffé latte" near the right edge of the default 320 px plan, with the é entered as e plus a combining acute. The label has room for six characters including the ellipsis. The five-code-point prefix ends at e and produces "Caffe…", dropping the accent. Retaining that letter should retain its accent.
- evidence: read
- severity: low
- size: function
- cause: truncation by code point
- confidence: sure

## The plan shades elapsed time as upcoming during reverse playback
- where: packages/panel/src/ui/Plan.tsx:64 (Plan)
- scenario: Run the mix backward from 1000 ms with pending marks at 980 and 990 ms, as in the panel's reverse-mark cases. The marks lie left of the playhead, but the plan shades the right side and labels its 2 s extent "ahead". The upcoming side is the one the clock is moving toward.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Plots.tsx, packages/panel/src/ui/Panel.tsx, packages/panel/src/agent.ts, packages/panel/src/protocol.ts
- size: design
- cause: forward-only shading and caption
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
