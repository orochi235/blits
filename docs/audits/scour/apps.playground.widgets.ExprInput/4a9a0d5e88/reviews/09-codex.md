## Blurring during IME composition can submit both the provisional and final text
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:81 (ExprInput)
- scenario: A user types an expression with a Japanese string literal, blurs while the kana is still provisional, and the IME delivers compositionend before the input event that replaces the kana with the selected kanji. The compositionend handler submits the provisional draft immediately, then onChange submits the finalized expression. Both strings can be valid expressions. In AimField, a valid submission can push a motion voice, so one edit can apply two pushes. Only the finalized expression should be submitted.
- evidence: read
- severity: medium
- fix: apps/playground/test/exprInput.test.ts
- size: function
- cause: compositionend submits the draft before the final input event
- confidence: sure

## Safari can treat the IME confirmation key as a field submission
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:49 (ExprInput.key)
- scenario: On Safari, press Enter to confirm a Japanese IME candidate in a focused expression field that has settling disabled, such as ExprRow. Safari can deliver compositionend before that keydown and mark the keydown as non-composing while still reporting IME key code 229. The handler sees both composing flags as false and commits on the IME confirmation key. The user should be able to confirm the candidate and continue editing until a separate Enter or blur.
- evidence: read
- severity: medium
- fix: apps/playground/test/exprInput.test.ts
- size: line
- cause: the key guard misses Safari's IME confirmation event
- confidence: likely

## Files read

apps/playground/src/widgets/ExprInput/ExprInput.module.css
apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx
apps/playground/src/widgets/ExprInput/ExprInput.tsx
apps/playground/src/widgets/ExprInput/index.ts
<!-- done: 2 findings, files read: 4 -->
