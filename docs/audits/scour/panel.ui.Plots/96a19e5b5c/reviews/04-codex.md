## Overlapping voices on the same track can hide a voice's entire bar
- where: packages/panel/src/ui/Plan.tsx:131 (LaneRow)
- scenario: Cue two voices together on the same track with the same finite duration, as when layering patches for one part. Both bars have identical geometry, and only the last bar can receive pointer hover, so the first voice's bar and its end tooltip cannot be distinguished or inspected. The coincident start and end tick tooltips still list both voices, but hovering anywhere inside the overlap identifies only one even though both are playing there.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: overlapping voice bars have identical geometry and independent hit targets
- confidence: sure

## The continuation arrow paints time before a voice is scheduled to start
- where: packages/panel/src/ui/Plan.tsx:165 (SpanBar)
- scenario: Schedule an indefinitely looping voice so its start is the furthest mark ahead. The shared axis ends at that start, so the start tick is at x=320, but the filled continuation arrow begins at x=314. The visible extent of the voice should begin at its start, even when its continuation needs an edge indicator.
- evidence: read
- severity: low
- fix:
- size: function
- cause: continuation geometry reserves six pixels without checking the span start
- confidence: sure

## The weight plot omits the fallback-read status shown on the channel plots
- where: packages/panel/src/ui/Plots.tsx:87 (Plots)
- scenario: Pick a subject that a live voice affects but the host skips reading this frame. The panel's fallback sample includes weights and has read=true. Channel plots carry the README's “read, not shown” status, while the weight plot from that same sample still says only “weightOf”. It should identify the fallback frame too.
- evidence: read
- severity: low
- fix:
- size: line
- cause: sample provenance suffix omitted on the weight plot path
- confidence: sure

## An offscreen voice can promote a track past the plan's lane limit
- where: packages/panel/src/ui/lanes.ts:90 (lanesIn)
- scenario: With the subject samples starting at 10 s, a track has a retained voice that ended at 9.9 s and its next voice starts at 11.5 s. Twelve other tracks have visible voices starting before 11.5 s. The 9.9 s voice disappears from the track, but its original sort position survives. That track can take a row ahead of one of the twelve earlier visible tracks, which the plan then hides behind its lane limit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: visible spans update lane start without updating lane order
- confidence: sure

## A long track label extends past the shared plot axis
- where: packages/panel/src/ui/Plan.tsx:128 (LaneRow)
- scenario: A track named “background lighting transitions for stage left” starts near the right side of the default 320 px timeline. The label moves to x=262, leaving 58 px, but still paints at full length because the SVG allows overflow. The panel gains horizontal scroll just for the tail of the label. The name should remain readable or inspectable within the plan's available width.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed allowance for unbounded label text
- confidence: sure

## Starting a touch swipe on a numeric chart cannot scroll the panel
- where: packages/panel/src/ui/ChannelPlot.tsx:22 (ChannelPlot styles)
- scenario: On a touchscreen, open the panel and select a subject with several numeric channels. Start an upward swipe in the middle of a chart to reach the channels below. The chart's Plot2D surface contributes touch-action:none, so the scroll container cannot pan from that gesture. The chart has no touch interaction that uses the gesture and should let the panel scroll.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: passive chart inherits gesture suppression from the interactive plot component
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

<!-- done: 6 findings, files read: 9 -->
