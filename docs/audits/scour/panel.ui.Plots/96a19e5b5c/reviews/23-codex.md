## The color strip moves a playhead that is already in the blank space after the final sample
- where: packages/panel/src/ui/ColorStrip.tsx:111 (ColorStrip)
- scenario: Render the public strip with width 320, range [0, 640], samples at 0 and 320, and playhead 322. The blue final cell occupies [160, 161) and the playhead projects to x=161, where its stroke already leaves the sample center visible. The inclusive right-edge test moves the line to 161.5, so it no longer marks the same time as a ChannelPlot with the same props.
- evidence: read
- severity: low
- fix:
- size: line
- cause: inclusive hit test extends the marker adjustment past the final cell
- confidence: sure

## The shared time axis leaves no lookahead after a fresh pick on a reversing mix
- where: packages/panel/src/ui/lanes.ts:138 (axisOf)
- scenario: Run a mix with retained history at rate -1 at mix time 5000 and pick a subject when there are no marks in the window. Samples contains just the new sample at 5000. The axis is [5000, 7000], so Plan shades zero width on the left and draws two seconds on the side the mix is moving away from. As successive samples arrive at decreasing times, Samples.push discards the previous sample and the problem repeats.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Plots.tsx
- size: function
- cause: axis lookahead always extends toward increasing mix time
- confidence: sure

## A track name can spill past the right edge despite the lane's truncation
- where: packages/panel/src/ui/Plan.tsx:155 (LaneRow)
- scenario: On the default 320 px plan, place a track with the six-character Chinese name 背景音乐轨道 near the right edge. Its label starts at x=262, and the 9 px estimate admits all six characters. The name uses 10 px text, where full-width CJK glyphs can use 10 px each, so the label extends to x=322 and the overflowing SVG draws it outside the plan.
- evidence: read
- severity: low
- fix:
- size: function
- cause: assumed character width is smaller than full-width glyphs
- confidence: sure

## Tick labels with emoji are hidden even when they fit
- where: packages/panel/src/ui/Plan.tsx:262 (ticksFor)
- scenario: Announce 🎵🎵🎵 at x=280 on a 320 px plan. The inline label begins at x=286 and three 9 px emoji fit in the 34 px available. UTF-16 length counts six and puts the estimated end at 340, so the valid label is withheld and the name can only be found by hovering.
- evidence: read
- severity: low
- fix:
- size: line
- cause: UTF-16 code units used to estimate rendered width
- confidence: sure

## Lines redrawn under a stationary pointer can show an incomplete tooltip
- where: packages/panel/src/ui/ChannelPlot.tsx:106 (ChannelPlot)
- scenario: Leave the pointer over blank space in a live weight plot after moving off its lines. A new sample redraws two lines so that they cross under the pointer. The stroke group only records coordinates on pointer move and clears them on leave, so the redraw's layout effect has no point to test. A hover over the new crossing has only the top line's name until the user moves the pointer again.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointer tracking limited to painted strokes
- confidence: likely

## Files read

packages/panel/src/ui/ChannelPlot.tsx
packages/panel/src/ui/ColorStrip.tsx
packages/panel/src/ui/Plan.tsx
packages/panel/src/ui/Plots.tsx
packages/panel/src/ui/hue.ts
packages/panel/src/ui/lanes.ts
packages/panel/src/ui/path.ts

<!-- done: 5 findings, files read: 7 -->
