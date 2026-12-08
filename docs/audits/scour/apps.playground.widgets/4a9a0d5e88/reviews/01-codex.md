## Crossing the span sliders silently replaces the selected end time
- where: apps/playground/src/widgets/ChannelPlot.stories.tsx:67 (Controls render)
- scenario: Enable span, then set From to 2000 and To to 1000. Both sliders accept those values, but the plot's timeSpan helper silently draws 2000–3000 while the controls still show 2000 and 1000. The story should enforce an ordered span or tell the user the selection is invalid.
- evidence: read
- severity: low
- fix:
- size: function
- cause: independent span controls pass invalid bounds
- confidence: sure

## Revising a rejected draft and then restoring it suppresses the next commit
- where: apps/playground/src/widgets/draft.ts:13 (useDraft)
- scenario: In CodePane, submit text the parent rejects, leaving value unchanged. Edit the text, then undo the edit without submitting the intermediate text. Press Ctrl+Enter again. The hook suppresses the new submission because sent still contains the rejected text, even though the draft changed in between. Duplicate commit events for an untouched draft should be suppressed, while a fresh edit should be eligible to commit.
- evidence: read
- severity: low
- fix:
- size: function
- cause: deduplication resets only when the parent value changes
- confidence: sure

## Files read

apps/playground/src/widgets/ChannelPlot.stories.tsx
apps/playground/src/widgets/Glyph.tsx
apps/playground/src/widgets/draft.ts

<!-- done: 2 findings, files read: 3 -->
