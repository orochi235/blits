## Overlapping voices on a track draw continuation arrows over each other
- where: packages/panel/src/ui/Plan.tsx:7 (Plan and SpanBar)
- scenario: Cue two voices on the same track with overlapping runs that extend beyond the displayed range. Plan assigns them separate rows 8 pixels apart, but both continuation arrows occupy the same rightmost columns and are 11 pixels tall. Their shapes overlap and the later arrow covers part of the earlier arrow's hover target. The separate rows should keep the continuation indicators distinct.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Plan.tsx
- size: line
- cause: row spacing is smaller than the continuation glyph
- confidence: sure

## The plan draws canceled cues as voices that played
- where: packages/panel/src/ui/lanes.ts:65 (lanesOf)
- scenario: Cancel a scheduled voice before it starts and open the plan while its cancellation is in the visible window. The engine suppresses the canceled voice's start mark but can still list its end at the retirement time. The panel treats that end as evidence of a voice running from before the window and draws a bar up to cancellation. A canceled cue should have no playing span. An end-only mark for a voice that actually started before the window still needs its bar, so the distinction must survive the mark feed.
- evidence: read
- severity: medium
- fix: packages/panel/src/protocol.ts, packages/panel/src/marks.ts, src/engine/marks/marks.ts
- size: design
- cause: missing start is treated as proof of an earlier start
- confidence: likely

## The mix trace hides the hover label for a coincident solo trace
- where: packages/panel/src/ui/ChannelPlot.tsx:74 (ChannelPlot)
- scenario: In the playground inspector, pick a subject during a stretch when only one voice contributes to a numeric channel and the mix equals that voice. Inspector supplies the thin solo followed by the thick mix. The mix path fully covers the solo's stroke and wins pointer hit testing, so the hover label always says mix even though both traces are present. The chart should make both series names available when their traces coincide.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/ChannelPlot.tsx
- size: design
- cause: series labels are reachable only through topmost stroke hit testing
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
