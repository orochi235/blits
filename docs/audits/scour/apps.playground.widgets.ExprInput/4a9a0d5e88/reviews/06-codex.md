## Blurring during IME composition can leave the expression uncommitted
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:76 (ExprInput)
- scenario: In an inspector expression row with settleOnIdle disabled, enter text with an IME and click away while its candidate is still active. If blur arrives before compositionend, the blur handler skips the commit and compositionend clears the flag without submitting. The finished text stays in the local draft even though leaving the field should commit it.
- evidence: read
- severity: medium
- size: function
- cause: blur during composition is discarded instead of deferred
- confidence: sure

## Turning off idle settling leaves an already scheduled commit active
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:38 (ExprInput)
- scenario: Type an expression with idle settling enabled, then have the parent set settleOnIdle to false before the idle delay expires while the field keeps focus. The pending timer submits the draft without Enter or blur, although the current prop says to wait for one of those events.
- evidence: read
- severity: low
- size: function
- cause: the prop gates timer scheduling but never cancels an existing wait
- confidence: sure

## Files read
apps/playground/src/widgets/ExprInput/ExprInput.module.css
apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx
apps/playground/src/widgets/ExprInput/ExprInput.tsx
apps/playground/src/widgets/ExprInput/index.ts
<!-- done: 2 findings, files read: 4 -->
