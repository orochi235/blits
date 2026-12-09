## The voice-fold story scrubs a standalone playhead over a hand-computed mix
- where: apps/playground/src/widgets/ChannelPlot.stories.tsx:63 (Controls.render)
- scenario: Open the default “two voices and the fold” story and drag Playhead. Forge changes the marker through a number prop, while the voice and fold data come from module-level trigonometry and addition. The story has no named mix or transport for the debug panel to seek. The repository demo rules require voice motion and folding through blits, with scrubbing through seek.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/ChannelPlot.stories.tsx
- size: design
- cause: synthetic voice samples and independent playhead state
- confidence: sure

## Files read

apps/playground/src/widgets/ChannelPlot.stories.tsx
apps/playground/src/widgets/Glyph.tsx
apps/playground/src/widgets/draft.ts

<!-- done: 1 findings, files read: 3 -->
