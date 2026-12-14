## The plan caption changes style when the first numeric plot appears
- where: packages/panel/src/ui/Plan.tsx:51 (Plan)
- scenario: Open the panel with a mix selected and no subject selected, or pick a subject whose samples produce only color strips and no weight series. The plan uses bp-plot-label, but only ChannelPlot inserts the rule for that class. The caption inherits the panel font size and foreground until a numeric plot mounts, at which point it switches to the small muted caption style. The plan should keep its caption style across selections.
- evidence: read
- severity: low
- size: line
- cause: caption style is owned by a sibling that may be absent
- confidence: sure

## The continuation arrow can show a voice playing before its start
- where: packages/panel/src/ui/Plan.tsx:164 (SpanBar)
- scenario: In a 320 px plan, cue a looping voice whose start supplies the rightmost mark and therefore lands at x=320. Its arrow paints from x=314 to x=320, entirely on the before-start side of its own start tick. The plan changelog says the arrow should start at the voice's start in this case. A continuation marker should indicate the voice plays beyond the visible range without painting time before it begins.
- evidence: read
- severity: low
- fix: packages/panel/test/charts.test.ts
- size: function
- cause: a fixed-width arrow is anchored to the right edge regardless of the start
- confidence: sure

## A voice on a shared track can cover another voice's entire hover target
- where: packages/panel/src/ui/Plan.tsx:131 (LaneRow)
- scenario: Cue two named voices on the same track at the same time, with the second lasting longer. Their bars occupy the same y coordinates and the later-painted bar covers every point on the shorter bar. The shorter voice's bar tooltip identifying it and giving its end time is unreachable, even between ticks. Overlapping voices should remain individually identifiable from their bars.
- evidence: read
- severity: low
- size: design
- cause: overlapping spans share identical hit areas and only the top bar receives pointer hits
- confidence: sure

## Lane names can make the plan overflow the shared plot width
- where: packages/panel/src/ui/Plan.tsx:128 (LaneRow)
- scenario: Cue a voice on a track called Lead vocals and supporting harmonies for the final chorus near the right of the plan. The lane label starts only 58 px from the right edge and the SVG allows overflow. The rest of its text draws beyond the shared axis and increases the scrollable width of the plots pane. The label should be positioned or truncated using its actual available width.
- evidence: read
- severity: low
- size: function
- cause: a fixed 60 px allowance is used for labels of any length
- confidence: sure

## Invisible color samples add empty layer bands to a cropped strip
- where: packages/panel/src/ui/ColorStrip.tsx:84 (ColorStrip)
- scenario: Draw the documented explicit range [1000, 2000] from samples at 0, 500 and 1000 ms. Give the first sample two ordered blend layers and the others only their shown color. The first sample ends at 500 ms and contributes no pixels, yet the strip draws two numbered checkerboard bands. Layer bands should correspond to layers that the strip can actually paint in the selected range.
- evidence: read
- severity: low
- size: function
- cause: layer count is taken from all samples before computing visible cells
- confidence: sure

## The lane cap can prefer late voices based on spans outside the plot
- where: packages/panel/src/ui/lanes.ts:90 (lanesIn)
- scenario: Keep a track with a short voice that ended before the first plotted sample and another voice starting near the right edge. Also schedule 12 tracks whose visible voices start earlier than that second voice. The old voice is removed from its lane and the lane's start is updated, but the old voice's order still puts that lane among the first 12. An earlier visible lane is then hidden by the cap even though the plan orders lanes by earliest start.
- evidence: read
- severity: low
- size: function
- cause: filtering changes the lane sort key without re-sorting
- confidence: sure

## The numeric playhead masks sample tooltips
- where: packages/panel/src/ui/ChannelPlot.tsx:88 (ChannelPlot)
- scenario: Pick a subject in the playground inspector when its history has one frame with a nonzero voice weight. Its thin voice series is a one-pixel round dot at x=0, directly under the one-pixel playhead at x=0. The playhead is painted later and receives the pointer hit, so hovering the dot does not show its series title. The playhead should let pointer hits reach the data, as the plan's playhead does.
- evidence: read
- severity: low
- size: line
- cause: the overlaid playhead has SVG pointer events enabled
- confidence: sure

## An RTL page reverses the plan's label anchoring without reversing its axis
- where: packages/panel/src/ui/Plan.tsx:140 (LaneRow)
- scenario: Open the panel on an Arabic page using html dir="rtl". The SVG inherits RTL direction, so its default start-aligned mark labels extend to the left of x. The label fit calculation still reserves space on the right. A mark near the left can therefore draw its label outside the axis, and nearby labels can overlap despite passing the spacing check. Text placement and the measured intervals should agree on an RTL host.
- evidence: read
- severity: low
- size: function
- cause: inherited SVG text direction disagrees with the fixed left-to-right label geometry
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
