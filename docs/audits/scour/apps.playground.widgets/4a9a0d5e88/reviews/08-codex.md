## The playhead control can show a time the plot draws at a different position
- where: apps/playground/src/widgets/ChannelPlot.stories.tsx:56 (Controls)
- scenario: Enable Span and set From to 2000 and To to 2500. The default playhead remains at 1500, and moving it anywhere from 0 through 2000 leaves the same red line at the left edge because ChannelPlot clamps the marker to the visible range. The story gives no indication that the selected time is off the plot. The control should stay within the displayed span or make the off-screen state clear.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ChannelPlot.stories.tsx
- size: function
- cause: playhead control bounds are independent of the displayed span
- confidence: sure

## Committing immediately after setting or reverting a draft reads the old text
- where: apps/playground/src/widgets/draft.ts:16 (useDraft)
- scenario: A caller with committed value `old` implements a single “replace and apply” action by calling `setDraft('new'); commit();` in its event handler. The field shows `new` after React renders, but the commit reads `old` and sends nothing. If an unsent draft is already visible, `revert(); commit();` in a single handler can send the discarded draft instead. Commit should use the latest text written through the hook’s editing actions.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/draft.ts
- size: function
- cause: editing queues state while commit reads the previous render’s snapshot
- confidence: sure

## Files read

apps/playground/src/widgets/ChannelPlot.stories.tsx
apps/playground/src/widgets/Glyph.tsx
apps/playground/src/widgets/draft.ts

<!-- done: 2 findings, files read: 3 -->
