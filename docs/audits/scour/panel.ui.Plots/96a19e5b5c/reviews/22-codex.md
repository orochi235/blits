## A color playhead moves off its time at the blank edge of the last colored cell
- where: packages/panel/src/ui/ColorStrip.tsx:111 (ColorStrip)
- scenario: A live panel color channel has color at 1000 ms but is absent from the next sample at 1012.5 ms. On a 320 px strip covering 0 through 4000 ms, the last painted cell spans x=80 to x=81 and the playhead for the missing sample lands at x=81. The inclusive cell test moves it to x=81.5 even though the current sample has no color to uncover. The number and plan plots mark x=81 for the same time.
- evidence: read
- severity: low
- size: line
- cause: inclusive hit test against a half-open painted cell
- confidence: sure

## Plan tick labels can disappear when the same text uses decomposed accents
- where: packages/panel/src/ui/Plan.tsx:262 (ticksFor)
- scenario: Announce `Café` in the live plan where the diamond places the label start 40 px from the right edge. With precomposed é, the label gets a 36 px budget and appears. With an e and combining acute accent, the canonically equivalent label is budgeted 45 px and disappears even though it takes the same space. Lane names already segment combined characters when estimating space.
- evidence: read
- severity: low
- size: line
- cause: tick width estimated from UTF-16 code units
- confidence: sure

## A stroke that moves under a stationary pointer never gets the combined tooltip
- where: packages/panel/src/ui/ChannelPlot.tsx:60 (ChannelPlot)
- scenario: In the live playground inspector, park the pointer over an empty part of a weight plot and let two weight strokes move under it. The move handler lives on the stroke group, so it never recorded the pointer over the empty area. The redraw's layout effect returns without hit-testing and each stroke still has its individual title. The topmost stroke can name both only after the user moves the pointer.
- evidence: read
- severity: low
- size: function
- cause: pointer tracking starts only after movement over a painted stroke
- confidence: sure

## Full-width lane names can extend past the right edge of the plan
- where: packages/panel/src/ui/Plan.tsx:155 (LaneRow)
- scenario: Cue a voice late on the time axis on a track named `東京都千代田`. At the rightmost label position the plan reserves 58 px, so the 9 px estimate allows all six graphemes. The lane name uses a 10 px font, and six full-width glyphs take 60 px in a full-width Japanese font. The final glyph crosses the plotted edge instead of the name being shortened to fit.
- evidence: read
- severity: low
- size: line
- cause: lane labels reuse the smaller tick font's width budget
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
