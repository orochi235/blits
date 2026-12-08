## Span controls can select an end the plot silently replaces
- where: apps/playground/src/widgets/ChannelPlot.stories.tsx:67 (Controls.render)
- scenario: Enable Span, set From to 1500 and To to 1000 → the controls display those endpoints, but `timeSpan` substitutes 2500 for To and the plot draws 1500–2500. The story should keep the endpoints ordered or show that the selected range is invalid. Equal endpoints trigger the same substitution.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ChannelPlot.stories.tsx
- size: function
- cause: independently editable endpoints are forwarded without validation
- confidence: sure

## A rejected draft stays suppressed after it is discarded and re-entered
- where: apps/playground/src/widgets/draft.ts:13 (useDraft)
- scenario: With `value` still `1`, enter `2` and commit while the parent rejects it. In ExprInput, press Escape to restore `1`, then enter `2` again and press Enter before the idle timeout → the new edit never reaches `onCommit`, because the saved submission survived the intervening draft change. Duplicate commit events for the same edit should be suppressed, while a new edit should be submitted.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/draft.ts
- size: function
- cause: deduplication resets only when the parent value changes
- confidence: sure

## Files read

apps/playground/src/widgets/ChannelPlot.stories.tsx
apps/playground/src/widgets/Glyph.tsx
apps/playground/src/widgets/draft.ts

<!-- done: 2 findings, files read: 3 -->
