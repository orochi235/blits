## A stationary pointer over empty plot space misses traces that move underneath it
- where: packages/panel/src/ui/ChannelPlot.tsx:103 (ChannelPlot)
- scenario: In the live inspector, put the pointer inside the plotting area between traces and leave it there while new samples redraw two traces under that point. The pointer was tracked only over the paths, so the redraw's hit test has no coordinates and the top trace's title omits the other trace. Overlaps should be named without requiring the user to move the pointer again.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointer tracking is attached to the trace group, which has no hit surface between strokes
- confidence: sure

## Color-strip layer numbers spill out of their rows on right-to-left pages
- where: packages/panel/src/ui/ColorStrip.tsx:158 (ColorStrip)
- scenario: Open the panel on a page with inherited RTL direction and pick a subject using an ordered color blend. Each layer number uses the default SVG start anchor at x=2. For RTL text this is the right edge of the glyph, so even a single digit starts left of the swatch, and longer numbers extend farther outside it. The layer numbers should stay inside their corresponding bands, as the plan's labels do on the same page.
- evidence: read
- severity: low
- fix:
- size: line
- cause: layer labels inherit RTL anchoring at a fixed left inset
- confidence: sure

## Plan ticks hide short announcement names that fit beside their marks
- where: packages/panel/src/ui/Plan.tsx:262 (ticksFor)
- scenario: Announce `🎬👩‍🎨` on a mix at a point that lands at x=275 on the 320 px plan, with no nearby marks. The label starts at x=281 and has 39 px available. The seven UTF-16 code units reserve 63 px and suppress the whole label, although these are two ordinary emoji glyphs at 9 px. The tick should use space based on the text it displays, as the lane name already does for joined emoji.
- evidence: read
- severity: low
- fix:
- size: function
- cause: tick label width uses UTF-16 code units
- confidence: sure

## The plan's full mark labels are available only on hover
- where: packages/panel/src/ui/Plan.tsx:80 (Plan)
- scenario: Put a named announcement on the right end of the plotted interval, then navigate the debugger with the keyboard or a screen reader. Its inline label is suppressed because it cannot fit, the line and diamond have no focus target, and the SVG is exposed as a single image named “plan”. The announcement's name and time, present in its pointer tooltip, have no equivalent way to be read.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: detailed mark information is published only as SVG tooltips inside an atomic graphic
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
