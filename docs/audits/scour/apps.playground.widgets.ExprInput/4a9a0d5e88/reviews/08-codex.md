## A pending idle commit survives switching to Enter-or-blur mode
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:38 (ExprInput)
- scenario: Type a change with idle settling enabled, then rerender the same field with settleOnIdle={false} before the idle delay expires. The pending callback still commits the edit without Enter or blur because the prop only gates scheduling and never disables the timer.
- evidence: read
- severity: medium
- size: line
- cause: idle mode omitted from timer configuration
- confidence: sure

## Blur can lose a composed edit in Enter-or-blur mode
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:76 (ExprInput)
- scenario: In a property expression row, click another field to finish an IME composition in an event sequence where blur arrives before compositionend. Blur skips the commit while composing, and compositionend only schedules a commit in idle mode. The user must refocus and commit again even though the field promises to commit on blur.
- evidence: read
- severity: medium
- size: function
- cause: blur during composition is discarded instead of deferred
- confidence: likely

## Files read

apps/playground/src/widgets/ExprInput/ExprInput.module.css
apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx
apps/playground/src/widgets/ExprInput/ExprInput.tsx
apps/playground/src/widgets/ExprInput/index.ts

<!-- done: 2 findings, files read: 4 -->
