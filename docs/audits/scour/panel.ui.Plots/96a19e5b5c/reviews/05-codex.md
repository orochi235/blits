## Color strips allocate layer rows for samples outside the displayed range
- where: packages/panel/src/ui/ColorStrip.tsx:84 (ColorStrip)
- scenario: Render a color history whose first sample has three ordered layers and whose subsequent samples are plain colors, with a range covering only those plain samples. The earlier sample contributes no cells but still adds three numbered checkerboard rows, suggesting the displayed interval has ordered layers.
- evidence: read
- severity: low
- size: function
- cause: band count uses all samples instead of visible cells
- confidence: sure

## A continuing voice is drawn before its start near the right edge of the plan
- where: packages/panel/src/ui/Plan.tsx:164 (SpanBar)
- scenario: On a 320 px plan, an open-ended voice starts at x=318. Its bar is suppressed and its continuation triangle starts at x=314, so the timeline paints that voice four pixels before its start tick. Only the portion at or beyond the voice's start should show its continuation.
- evidence: read
- severity: low
- size: line
- cause: continuation marker width ignores the visible span width
- confidence: sure

## The plan caption changes style when the last numeric plot goes away
- where: packages/panel/src/ui/Plan.tsx:51 (Plan)
- scenario: Pick a numeric subject and then clear the subject selection while keeping the mix selected. The plan stays mounted, but its caption loses its small muted styling because the only stylesheet defining its class is emitted by the now-unmounted ChannelPlot.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/panel.css
- size: line
- cause: caption depends on another component's optional stylesheet
- confidence: sure

## Recent completed lanes can hide the entire upcoming plan
- where: packages/panel/src/ui/Plan.tsx:41 (Plan)
- scenario: In a mix with a picked subject and a ten-second plot history, cue twelve untracked one-shots in rapid succession and then schedule another voice to start in one second. While the one-shots' marks stay inside the plot range, all twelve completed lanes sort before the upcoming voice. The caption counts one more lane, but scrolling cannot reveal it or its marks, so the plan panel cannot show the only thing coming up.
- evidence: read
- severity: medium
- size: function
- cause: earliest-first lane cap with no way to reveal omitted lanes
- confidence: sure

## Clipping the lane history leaves the displayed lanes sorted by hidden starts
- where: packages/panel/src/ui/lanes.ts:90 (lanesIn)
- scenario: Track A has voices spanning 0–100 ms and 1200–1800 ms. Track B has one spanning 800–1800 ms. On a range of 700–2000 ms, the visible start of A is 1200 and B starts at 800, but A still appears first because the order was computed using its fully hidden first span. The documented earliest-start order should use the visible spans.
- evidence: read
- severity: low
- size: function
- cause: lane order retained after visible starts change
- confidence: sure

## A plot playhead intercepts the series hover target at the current sample
- where: packages/panel/src/ui/ChannelPlot.tsx:27 (ChannelPlot)
- scenario: A weight series first appears in the current frame. It draws a one-pixel round dot at the playhead. The one-pixel vertical playhead is rendered over the dot and receives the pointer hit, so the only point for this voice cannot show its name tooltip.
- evidence: read
- severity: low
- size: line
- cause: decorative playhead participates in pointer hit testing
- confidence: sure

## Right-to-left hosts reverse the plan labels' anchors without reversing their positions
- where: packages/panel/src/ui/panel.css:1 (:host)
- scenario: Mount the panel on an Arabic page with html dir="rtl". The shadow host's all reset leaves direction inherited. At the left edge of the plan, a track label at x=4 uses its right edge as the SVG text anchor and extends left of the scrolling plot area. Mark labels likewise extend left of the space reserved for them by ticksFor.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/Plan.tsx
- size: line
- cause: inherited direction changes SVG text anchoring while the axis stays left-to-right
- confidence: likely

## A shared track can hide an entire voice bar under another voice's bar
- where: packages/panel/src/ui/Plan.tsx:131 (LaneRow)
- scenario: Cue a 500 ms accent on the same track as a sustained voice, at the same start time. The sustained voice sorts after the accent if cued second and its bar covers the accent's entire bar with the same geometry in y. Hovering between the accent's marks reports the sustained voice, with no exposed part of the accent's bar to inspect separately.
- evidence: read
- severity: low
- size: design
- cause: overlapping voices share one bar position and compete for the same pointer area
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

<!-- done: 8 findings, files read: 9 -->
