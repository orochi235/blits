## The two-voice fold story plots a sum fabricated outside blits
- where: apps/playground/src/widgets/ChannelPlot.stories.tsx:10 (Controls, TwoVoicesAndTheFold)
- scenario: Open the default Controls story or TwoVoicesAndTheFold. The line labeled “fold” comes from adding the two synthetic arrays in JavaScript, so it displays the same values regardless of how blits actually folds the two voices. CLAUDE.md requires demos that show an engine operation to use blits for that operation.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hand-computed engine output
- confidence: sure

## Files read

apps/playground/src/widgets/ChannelPlot.stories.tsx
apps/playground/src/widgets/Glyph.tsx
apps/playground/src/widgets/draft.ts

<!-- done: 1 findings, files read: 3 -->
