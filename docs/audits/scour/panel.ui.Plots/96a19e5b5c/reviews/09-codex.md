## An open plan bar can start before the voice's start tick
- where: packages/panel/src/ui/Plan.tsx:196 (SpanBar)
- scenario: Draw a voice starting at 990 ms in a 0–1000 ms, 320 px plan with no known end. Its start tick is at pixel 317, but the arrow begins at pixel 314, implying activity before the scheduled start. The in-range arrow should begin at or after the start tick.
- evidence: read
- severity: low
- fix:
- size: line
- cause: continuation arrow width ignores the span start
- confidence: sure

## A plan caption changes style when a numeric plot mounts
- where: packages/panel/src/ui/Plan.tsx:67 (Plan)
- scenario: Open the panel with a mix selected and no subject, then pick a subject with numeric channels. The existing plan caption gains the small muted plot style only once ChannelPlot mounts and injects the bp-plot-label rule. Its style should be available whenever the plan is shown.
- evidence: read
- severity: low
- fix:
- size: line
- cause: caption depends on a sibling's stylesheet
- confidence: sure

## Picking a subject can hide upcoming marks on a reversing mix
- where: packages/panel/src/ui/lanes.ts:117 (axisOf)
- scenario: Run the mix backward from 1000 ms with upcoming announcements at mix times 980 and 990 ms, as in packages/panel/test/marks.test.ts. Pick a subject without backfillable history so its first sample is at 1000 ms. The shared axis starts at that sample, and Plan filters out both upcoming announcements. With no subject selected they are within the axis. Picking a subject should retain the plan's upcoming marks within the displayed horizon.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Plots.tsx
- size: function
- cause: the first sample overrides the lower bound for marks as well as samples
- confidence: sure

## The weight plot claims its weights came from a fallback pose read
- where: packages/panel/src/ui/Plots.tsx:87 (Plots)
- scenario: Pick a subject the host does not probe or pull on the current frame. sampleOf sets read when it evaluates the fallback pose, but gets the chart's weights separately through handle.weightOf, exactly as on a frame the host probed. The weight plot inherits the pose's “read, not shown” suffix and presents those weights as fallback readings. The suffix belongs to the pose channels.
- evidence: read
- severity: low
- fix:
- size: line
- cause: pose provenance is reused for independent weight data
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
