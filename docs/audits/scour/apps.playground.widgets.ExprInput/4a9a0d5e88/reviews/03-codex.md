## IME candidate selection can commit an unfinished expression
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:30 (ExprInput)
- scenario: While entering a Japanese string literal with an IME, press Enter to accept a candidate while composition is active, or pause for longer than the idle delay while choosing a candidate. Enter runs the expression commit directly, and the composing input changes also arm the idle commit. Either can send the partial draft to the caller. Escape during composition also runs the widget's reset when the user is only canceling the IME conversion. Expression commits and resets should respect active composition.
- evidence: read
- severity: medium
- size: function
- cause: commit and reset handlers ignore IME composition
- confidence: likely

## Mobile auto-capitalization can change case-sensitive expression source
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:44 (ExprInput)
- scenario: Clear an expression and start with `true` using a mobile keyboard with sentence auto-capitalization. The input disables spell checking but leaves auto-capitalization at the browser default, so the keyboard can enter `True`. The evaluator receives an identifier instead of a boolean literal. The code field should disable automatic capitalization.
- evidence: read
- severity: low
- size: line
- cause: native auto-capitalization left enabled for code input
- confidence: likely

## Files read

apps/playground/src/widgets/ExprInput/ExprInput.module.css
apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx
apps/playground/src/widgets/ExprInput/ExprInput.tsx
apps/playground/src/widgets/ExprInput/index.ts

<!-- done: 2 findings, files read: 4 -->
