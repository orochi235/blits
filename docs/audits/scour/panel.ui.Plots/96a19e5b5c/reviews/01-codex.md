## A visible track draws arrows for voices beyond the time window
- where: packages/panel/src/ui/Plan.tsx:119 (LaneRow)
- scenario: A track contains a voice intersecting the displayed range and a second voice starting after its right edge → the second voice gets an arrow at the right edge as if it were already playing there. Only spans intersecting the visible range should render.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/lanes.ts if span clipping is performed when selecting visible lanes
- size: function
- cause: lane-level visibility without span-level visibility
- confidence: sure

## Marks on different voices collide on a shared track
- where: packages/panel/src/ui/Plan.tsx:159 (SpanBar)
- scenario: Two voices sharing a track start within one plotted pixel, or one ends as the next starts → each span draws its own tick and label at the same coordinates. The labels stack and the top tick hides the other tooltip. The shared row should group marks by pixel and lay out its labels together.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: tick grouping and spacing scoped to each span
- confidence: sure

## A missing color sample can leave an earlier color painted in its pixel
- where: packages/panel/src/ui/ColorStrip.tsx:53 (cellsOf)
- scenario: With identity projection, a red sample at x=10.1 is followed by an undefined sample at x=10.8 and a blue sample at x=12 → pixel 10 stays red even though the last sample in that pixel has no color. The missing sample should leave that pixel on the checkerboard.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: missing samples bypass pixel replacement
- confidence: sure

## A plan continuation arrow can extend past the right edge
- where: packages/panel/src/ui/Plan.tsx:142 (SpanBar)
- scenario: A voice with no known end starts at the last visible mark, which is also the right edge of the shared axis → the arrow starts at x=320 and its tip reaches x=326. Its visible position implies time beyond the axis, and it can be clipped by the surrounding scroll pane. The marker should fit at the edge.
- evidence: read
- severity: low
- fix: none
- size: function
- cause: fixed arrow length after clamping its base
- confidence: sure

## The final mark label has no right-edge space check
- where: packages/panel/src/ui/Plan.tsx:201 (ticksFor)
- scenario: A future host announcement stretches the axis to the announcement's time → its tick lands at the right edge and the label starts another six pixels to the right. The label may be cut off by the plot pane or force horizontal scrolling even when the full time axis fits. Place the label within available space or leave its name on the tooltip.
- evidence: read
- severity: low
- fix: none
- size: function
- cause: label spacing checks only the preceding tick
- confidence: sure

## An empty requested time range discards the sample range
- where: packages/panel/src/ui/path.ts:46 (timeSpan)
- scenario: Give a plot sample times of 0, 1000, and 3000 with a requested range of [2000, 2000], as when both range controls meet → the axis becomes [2000, 3000], hiding the earlier samples. The documented fallback for an empty range is the samples' own span, [0, 3000].
- evidence: read
- severity: low
- fix: none
- size: line
- cause: rejected explicit span still supplies bounds
- confidence: sure

## A long mix name can push the collapsed panel controls off screen
- where: packages/panel/src/ui/panel.css:92 (.bp-name)
- scenario: On a phone-sized viewport, select a mix with a long name and collapse the panel → its nonwrapping name and unconstrained pill can be wider than the viewport, placing the expand button off screen. The position clamp can move the pill to x=0 but cannot bring its controls into view. The name should yield space to the controls.
- evidence: read
- severity: medium
- fix: none
- size: function
- cause: unbounded nonwrapping flex item in a fixed pill
- confidence: sure

## The weight plot loses a voice's name while its samples are still visible
- where: packages/panel/src/ui/Plots.tsx:16 (weightSeriesFor)
- scenario: A named voice finishes and disappears from the current voice list while its weight samples and end mark are still visible → its weight tooltip changes to a numeric ID, even though the plan can still identify it by name. Keep using the available name for the same recorded voice.
- evidence: read
- severity: low
- fix: none
- size: function
- cause: historical series labeled from the current voice list alone
- confidence: sure

## A finite channel value can put its entire trace outside the plot
- where: packages/panel/src/ui/path.ts:25 (rangeOf)
- scenario: Plot two finite readings of 1e301 and 1.1e301 → the axis is padded around 1e300, while the path still projects the original readings. The clip rectangle then removes the whole trace. The range and projection should preserve and display these finite values consistently.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/ChannelPlot.tsx
- size: function
- cause: range clamps values that the path projects unchanged
- confidence: sure

## A non-finite timestamp breaks a numeric trace
- where: packages/panel/src/ui/path.ts:72 (pathOf)
- scenario: Pass times [0, NaN, 200, 300] and four finite values with a valid explicit range → pathOf emits an LNaN command, so the SVG parser stops and drops the valid segment from 200 to 300. Treat the bad timestamp as a gap and start a new stroke for subsequent valid points.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: path validation checks the value but not its timestamp
- confidence: sure

## A color sample before the selected range can paint inside it
- where: packages/panel/src/ui/ColorStrip.tsx:52 (cellsOf)
- scenario: Set range to [100, 420] at the default width, with the last color sample at 99.5 → it projects to -0.5, and the synthetic next position of 0.5 makes it paint pixel zero even though all samples lie before the range. Giving the last sample a pixel should not pull a sample across the left boundary.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: synthetic final-cell width participates in range intersection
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
<!-- done: 11 findings, files read: 9 -->
