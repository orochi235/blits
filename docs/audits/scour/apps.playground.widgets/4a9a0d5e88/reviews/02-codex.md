## ChannelPlot span sliders can select a window beyond the sample data
- where: apps/playground/src/widgets/ChannelPlot.stories.tsx:67 (Controls.render)
- scenario: Enable span, set From to 3000 and leave To at 3000. The story passes equal endpoints and the plot expands them to 3000–4000, leaving only the final sample at the left edge and no visible series. The controls should keep the endpoints ordered and distinct so the plot shows the selected window.
- evidence: read
- severity: low
- fix:
- size: function
- cause: independent sliders pass degenerate ranges through to the plot fallback
- confidence: sure

## Editing away from a rejected draft does not let the same text be submitted again
- where: apps/playground/src/widgets/draft.ts:13 (useDraft)
- scenario: In ExprInput, submit a rejected expression, press Escape to restore the accepted value, then paste the same expression and press Enter. The intervening edit should allow a new submission, but the hook compares against the last submitted text and suppresses the retry because the accepted prop never changed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: submission cache survives local draft changes
- confidence: sure

## Files read

apps/playground/src/widgets/ChannelPlot.stories.tsx
apps/playground/src/widgets/Glyph.tsx
apps/playground/src/widgets/draft.ts

<!-- done: 2 findings, files read: 3 -->
