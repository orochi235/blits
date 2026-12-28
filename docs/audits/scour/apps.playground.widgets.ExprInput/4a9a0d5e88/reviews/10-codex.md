## Ending an IME composition after blur can submit the interim text
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:83 (ExprInput)
- scenario: Click away from the expression field while an IME candidate is open. If the browser delivers blur, then compositionend, then the final input event with the selected candidate, compositionend immediately submits the last interim string from onChange. The final input event then submits the selected string separately. For the push field, each string that yields a valid vector can apply a push, so an interim composition can change motion before the intended push lands. The field should submit only the finalized text.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: compositionend commits the cached draft before the final input event
- confidence: sure

## Confirming an IME candidate can also submit the expression
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:49 (ExprInput)
- scenario: In Safari, confirm a Japanese IME candidate with Enter while editing an anchor. Safari can deliver compositionend before the confirming keydown and report that key as Enter with isComposing false and keyCode 229. The widget has already cleared its composing flag, so the same Enter submits the anchor. The candidate confirmation should leave the draft open until a separate Enter or blur.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: key handling misses the legacy IME key marker after compositionend
- confidence: likely

## Files read

apps/playground/src/widgets/ExprInput/ExprInput.module.css
apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx
apps/playground/src/widgets/ExprInput/ExprInput.tsx
apps/playground/src/widgets/ExprInput/index.ts

<!-- done: 2 findings, files read: 4 -->
