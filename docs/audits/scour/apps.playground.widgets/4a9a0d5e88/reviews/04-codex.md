## The plot controls silently replace an end time at or before the start time
- where: apps/playground/src/widgets/ChannelPlot.stories.tsx:67 (Controls.render)
- scenario: Enable Span, leave From at 0 ms, and move To to 0 ms. The plot shows 0–1000 ms while the controls show 0–0 ms. Moving From past To likewise produces a one-second span starting at From. The controls should keep the bounds ordered or explain the invalid interval.
- evidence: read
- severity: low
- fix:
- size: function
- cause: independently editable bounds passed without validation
- confidence: sure

## A rejected draft cannot be retried after the user cancels and retypes it
- where: apps/playground/src/widgets/draft.ts:13 (useDraft)
- scenario: In ExprInput, enter a draft that the parent rejects while retaining the original value. Press Escape to restore the original text, then retype the rejected draft and press Enter. No commit reaches the parent because the last-sent marker survived the intervening draft edits. The new edit should be eligible for one commit, with subsequent idle, Enter, or blur events for that same edit deduplicated.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: deduplication resets only when the committed prop changes
- confidence: sure

## Files read
apps/playground/src/widgets/ChannelPlot.stories.tsx
apps/playground/src/widgets/Glyph.tsx
apps/playground/src/widgets/draft.ts
<!-- done: 2 findings, files read: 3 -->
