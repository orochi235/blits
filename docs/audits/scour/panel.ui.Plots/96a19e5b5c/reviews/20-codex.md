## The plan shades marks that already passed on a gridded mix as still ahead
- where: packages/panel/src/ui/Plots.tsx:57 (Plots)
- scenario: A mix has a 100 ms grid, its raw clock is at 1050 ms, its plots show the 1000 ms sample, and it announced a mark for 1025 ms. The plan draws that already-passed mark in the shaded region labeled "ahead" because it uses the sample playhead as the boundary. Keep the sample marker aligned across plots and start the plan's ahead region at the raw clock.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Plan.tsx
- size: function
- cause: one timestamp used for both the displayed sample and the plan's time boundary
- confidence: sure

## Reverse playback can leave the shared axis with no room ahead
- where: packages/panel/src/ui/lanes.ts:132 (axisOf)
- scenario: Pick a subject on a mix without backfill, with no marks and its first sample at 5000 ms. Run the mix backward. At each decreasing frame Samples.push removes later samples, so the current sample remains the first and only one. The axis is [5000, 7000] at that first frame and keeps allocating its default two seconds to the right, while Plan shades only to the left and reports no time ahead.
- evidence: read
- severity: medium
- fix: packages/panel/src/ui/Plots.tsx
- size: function
- cause: default lookahead always extends toward increasing time
- confidence: sure

## Full-width track names run past the plan's right edge
- where: packages/panel/src/ui/Plan.tsx:155 (LaneRow)
- scenario: A track starts near the left edge and has a 35-character Japanese name. The default 320 px plan allows all 35 graphemes from x=4 because it budgets 9 px apiece, but the 10 px lane font can give each full-width glyph a 10 px advance. The untruncated label extends to x=354 and the SVG lets it overflow. The visible label should fit while the title preserves the full name.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed grapheme width smaller than the rendered glyph advance
- confidence: likely

## Traces that redraw under a pointer in empty plot space keep separate hover titles
- where: packages/panel/src/ui/ChannelPlot.tsx:107 (ChannelPlot)
- scenario: Move the mouse off the strokes while remaining inside a running weight plot, then hold it still. Two weight traces redraw under the mouse at the same height. Leaving the old strokes cleared the coordinates, and the group only records pointer moves on its painted paths, so the layout-effect hit test returns early. The top trace still has only its own title instead of a title naming both.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pointer tracking is limited to painted strokes
- confidence: sure

## The color playhead can jump to the right after leaving the latest swatch
- where: packages/panel/src/ui/ColorStrip.tsx:111 (ColorStrip)
- scenario: The panel clock can advance while the picked subject has no new color sample. With range [0, 640] and default width, a final color sample at 321 ms occupies [160, 161). At 322 ms the playhead is exactly at x=161 and is already in the empty region, but the inclusive right-edge comparison sends it to x=161.5. Advancing to 322.5 ms then draws it at x=161.25, so the line moves left as time advances. A playhead in the next column should use the shared axis position.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the right boundary of the swatch is treated as part of the swatch
- confidence: sure

## Files read

packages/panel/src/ui/ChannelPlot.tsx
packages/panel/src/ui/ColorStrip.tsx
packages/panel/src/ui/Plan.tsx
packages/panel/src/ui/Plots.tsx
packages/panel/src/ui/hue.ts
packages/panel/src/ui/lanes.ts
packages/panel/src/ui/path.ts

<!-- done: 5 findings, files read: 7 -->
