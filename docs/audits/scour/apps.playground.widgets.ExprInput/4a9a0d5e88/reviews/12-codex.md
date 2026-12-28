## Blurring during IME composition can submit the intermediate text and the final text
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:81 (ExprInput)
- scenario: In AimField's push expression, use a Japanese IME inside a comment on a valid expression such as `(s) => 1 /* kana */` and click away during conversion. If blur precedes compositionend and the final input event follows compositionend with different comment text, compositionend immediately submits the intermediate expression and the final input submits the finished expression. Both compile, so AimField applies the push twice for one edit. Only the finalized expression should be submitted.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: compositionend submits before the final input event can update the draft
- confidence: sure

## The IME confirmation key can also submit the expression
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:49 (ExprInput)
- scenario: In Safari with a Japanese IME, press Enter to confirm a conversion while editing an anchor. Safari can deliver the compositionend before the confirmation keydown and report isComposing as false with keyCode 229. Both guards then pass, and the Enter handler can commit the anchor even though the user only confirmed the IME candidate.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: key guard misses the browser's IME confirmation marker
- confidence: likely

## Files read

apps/playground/src/widgets/ExprInput/ExprInput.module.css
apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx
apps/playground/src/widgets/ExprInput/ExprInput.tsx
apps/playground/src/widgets/ExprInput/index.ts

<!-- done: 2 findings, files read: 4 -->
