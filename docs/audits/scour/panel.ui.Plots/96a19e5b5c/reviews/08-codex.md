## A clipped short voice loses its name on hover in the plan
- where: packages/panel/src/ui/Plan.tsx:210 (SpanBar)
- scenario: A named voice starts in the last six pixels of the plan and continues beyond the window, as a loop can. Its bar rectangle is omitted and hovering the remaining arrow shows only the end status. The arrow should identify the voice, particularly when it shares a track lane with other voices.
- evidence: read
- severity: low
- fix:
- size: line
- cause: continuation glyph omits the voice label
- confidence: sure

## Partially pulled subjects label displayed channels as read by the panel
- where: packages/panel/src/ui/Plots.tsx:60 (Plots)
- scenario: An app pulls x to render a subject whose mix also declares another channel. The agent's sampleOf preserves the pulled x, fills the missing channel through a panel read, and sets the sample-wide read flag. Plots then labels x “read, not shown” even though its value came from the app's pull. The label should identify the provenance of the channel it accompanies.
- evidence: read
- severity: low
- fix: packages/panel/src/samples.ts, packages/panel/src/protocol.ts, packages/panel/src/store.ts
- size: design
- cause: sample-wide provenance applied to every channel
- confidence: sure

## A canceled cue can appear to have played all the way from the left edge
- where: packages/panel/src/ui/lanes.ts:67 (lanesOf)
- scenario: Cue a named voice for a future time and cancel it before it starts on a mix retaining history. If the retained done voice contributes an end mark, listedMarkOf suppresses its start because it never began. lanesOf treats the end-only mark as a span starting at negative infinity, so the plan can show a bar from the left edge to the cancellation. An end for an unstarted cue should not create a playback bar, while an end for a voice that started before the marks window still needs its clipped bar.
- evidence: read
- severity: low
- fix: packages/panel/src/marks.ts, packages/panel/src/protocol.ts
- size: design
- cause: missing start conflates an unstarted cue with a clipped start
- confidence: likely

## Files read

packages/panel/src/ui/ChannelPlot.tsx
packages/panel/src/ui/ColorStrip.tsx
packages/panel/src/ui/Plan.tsx
packages/panel/src/ui/Plots.tsx
packages/panel/src/ui/hue.ts
packages/panel/src/ui/lanes.ts
packages/panel/src/ui/path.ts

<!-- done: 3 findings, files read: 7 -->
