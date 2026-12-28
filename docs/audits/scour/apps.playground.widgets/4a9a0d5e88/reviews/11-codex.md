## Restoring the original visible code can still rewrite an imported patch
- where: apps/playground/src/widgets/draft.ts:21 (useDraft)
- scenario: Import a composition whose function patch has CRLF line endings in its `at` string. In PatchPanel's CodePane, type a character, delete it, and then blur. CodePane receives LF-normalized text from the textarea, so the hook sees a difference from the saved CRLF string and calls onCommit, rewriting the patch despite the editor showing exactly its original contents. Restoring the displayed code before committing should preserve the saved source.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/CodePane/CodePane.tsx
- size: line
- cause: raw source compared with textarea-normalized draft
- confidence: sure

## Files read

apps/playground/src/widgets/ChannelPlot.stories.tsx
apps/playground/src/widgets/Glyph.tsx
apps/playground/src/widgets/draft.ts

<!-- done: 1 findings, files read: 3 -->
