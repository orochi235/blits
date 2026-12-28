## The span controls draw a playhead where the story says there is none
- where: apps/playground/src/widgets/ChannelPlot.stories.tsx:73 (Controls.render)
- scenario: Enable Span, set From to 2000 ms, and leave To at 3000 ms and Playhead at its default 1500 ms. The status correctly reports that 1500 ms is outside the plotted span, but the plot pins its red playhead to the left edge, the position for 2000 ms. There should be no playhead marker inside the selected span until the playhead enters it.
- evidence: read
- severity: low
- fix: packages/panel/src/ui/ChannelPlot.tsx
- size: function
- cause: raw out-of-span time passed to a plot that clamps its marker to the edge
- confidence: sure

## Files read
apps/playground/src/widgets/ChannelPlot.stories.tsx
apps/playground/src/widgets/Glyph.tsx
apps/playground/src/widgets/draft.ts

<!-- done: 1 findings, files read: 3 -->
