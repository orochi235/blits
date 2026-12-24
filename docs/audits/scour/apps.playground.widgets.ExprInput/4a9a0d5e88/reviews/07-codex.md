## Blurring a field during IME composition can skip its commit
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:76 (ExprInput)
- scenario: In a property expression row from SpecFields.tsx, use an IME to enter a Japanese string literal and click another field. If blur arrives before compositionend, the blur handler stops the idle timer and skips sending the draft. Compositionend only clears the composition flag because the row sets settleOnIdle to false. The finished expression stays in the unfocused draft while the property keeps its old value. Leaving the field should commit the finalized text.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: blur during composition is discarded
- confidence: likely

## Switching off idle commits leaves an already scheduled commit active
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:38 (ExprInput)
- scenario: Type with settleOnIdle enabled, then rerender the same field with settleOnIdle false before the idle delay expires. The queued callback still sends the draft while the field is focused, even though the current prop promises to wait for Enter or blur.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the prop gates new scheduling without disabling the idle hook
- confidence: sure

## Files read

apps/playground/src/widgets/ExprInput/ExprInput.module.css
apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx
apps/playground/src/widgets/ExprInput/ExprInput.tsx
apps/playground/src/widgets/ExprInput/index.ts

<!-- done: 2 findings, files read: 4 -->
