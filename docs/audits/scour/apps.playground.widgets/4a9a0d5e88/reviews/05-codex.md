## The span controls can display a different endpoint from the plot
- where: apps/playground/src/widgets/ChannelPlot.stories.tsx:67 (Controls.render)
- scenario: Enable Span and set From to 1500 and To to 1000 → both values are allowed, but the plot silently shows 1500–2500 while the control still shows 1000. The controls should keep the endpoints ordered or indicate that the selected range is invalid.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ChannelPlot.stories.tsx
- size: function
- cause: independent endpoint sliders pass a reversed or empty range into the plot's fallback
- confidence: sure

## Editing away from a rejected draft and back leaves it uncommittable
- where: apps/playground/src/widgets/draft.ts:13 (useDraft)
- scenario: An ExprInput with value `1` submits `2`, which the parent rejects. The user presses Escape to restore `1`, types `2` again, and presses Enter → the callback is skipped because `sent.current` is still `2`. The second edit should allow a new commit, while Enter followed by blur on an untouched draft should still send only once.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/draft.ts
- size: function
- cause: the submission marker resets only when the parent value changes
- confidence: sure

## Files read

apps/playground/src/widgets/ChannelPlot.stories.tsx
apps/playground/src/widgets/Glyph.tsx
apps/playground/src/widgets/draft.ts

<!-- done: 2 findings, files read: 3 -->
