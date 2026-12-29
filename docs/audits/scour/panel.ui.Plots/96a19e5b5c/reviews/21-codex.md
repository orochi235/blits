## Picking a subject can erase the entire ahead region of a backward-running mix
- where: packages/panel/src/ui/lanes.ts:138 (axisOf)
- scenario: Run a mix without history backward at mix time 5000 ms with no marks to the left. Without a picked subject the axis shows 2000 ms to the left. Pick a subject and receive its first sample at 5000 ms. The left edge jumps to 5000 ms and the plan loses all its ahead shading while keeping 2000 ms to the right, which the clock is moving away from. The sample should share an axis that still shows upcoming time on the left.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Plots.tsx
- size: function
- cause: forward-only default axis padding
- confidence: sure

## The color strip shifts a playhead already in the pixel after the final swatch
- where: packages/panel/src/ui/ColorStrip.tsx:111 (ColorStrip)
- scenario: With times [0, 321] and range [0, 640], the last sample projects to x=160.5 and paints column [160, 161). A playhead at 322 ms is already in the next column at x=161 and leaves the swatch visible. The inclusive right-edge check moves the playhead to x=161.5, out of alignment with the numeric plot.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inclusive upper bound on the swatch pixel
- confidence: sure

## Lines that move under a stationary pointer can keep single-series titles
- where: packages/panel/src/ui/ChannelPlot.tsx:109 (ChannelPlot)
- scenario: In the playground inspector, move the pointer into a blank part of the numeric plot and leave it still. Let the running plot redraw so two coincident traces pass under it. The SVG group receives pointer moves only over its painted paths, so the blank part never records the pointer coordinates. The redraw hit test returns early, leaving the hovered path titled with its own name when it should name both traces.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pointer tracking limited to painted strokes
- confidence: sure

## Canonically equivalent announcement names get different label visibility
- where: packages/panel/src/ui/Plan.tsx:262 (ticksFor)
- scenario: Announce Café at a time projecting to x=275 on the 320 px plan. The label starts at x=281 with 39 px available, so the four-code-unit spelling passes the 36 px estimate. Spell the same name as Cafe followed by a combining acute accent and the label is hidden by a 45 px estimate even though it draws as the same four letters in the same space.
- evidence: read
- severity: low
- fix:
- size: line
- cause: UTF-16 code unit count used for label width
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
