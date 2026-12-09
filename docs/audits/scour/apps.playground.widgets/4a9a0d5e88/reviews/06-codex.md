## A rejected start anchor cannot be retried after the voice leaves its span
- where: apps/playground/src/widgets/draft.ts:17 (useDraft)
- scenario: Give a voice inside a span with no saved anchor a valid start placement such as `{"start":{"after":"intro"}}`, referring to an existing voice outside the span, and press Enter. AnchorRow rejects start placements under spans. Change the voice's owner to none while keeping that voice selected, then return to the anchor field and press Enter. The stored anchor is still empty and the field still displays the attempted placement, but the hook suppresses it as already sent even though it is now valid.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AnchorRow.tsx
- size: function
- cause: submission deduplication ignores changes in validation context
- confidence: sure

## Files read

apps/playground/src/widgets/ChannelPlot.stories.tsx
apps/playground/src/widgets/Glyph.tsx
apps/playground/src/widgets/draft.ts

<!-- done: 1 findings, files read: 3 -->
