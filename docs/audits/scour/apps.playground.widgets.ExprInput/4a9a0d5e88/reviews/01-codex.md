## Keyboard and idle handling can commit an unfinished IME draft
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:31 (ExprInput)
- scenario: Type a Japanese identifier using an IME and press Enter to accept a candidate while the key event is still marked as composing. The key handler can send the intermediate draft before the finalized text reaches onChange. Pausing during composition can also send intermediate text because onChange arms the idle timer. The draft should settle only after composition ends.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: commit triggers ignore composition state
- confidence: likely

## Files read

apps/playground/src/widgets/ExprInput/ExprInput.module.css
apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx
apps/playground/src/widgets/ExprInput/ExprInput.tsx
apps/playground/src/widgets/ExprInput/index.ts

<!-- done: 1 findings, files read: 4 -->

