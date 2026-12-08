## IME composition can commit unfinished expression text
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:47 (ExprInput)
- scenario: While entering a Japanese string literal in the expression, pause with the IME candidate window open. Each change arms the idle commit, so a long enough pause sends the provisional text to the parent while the user is still choosing a candidate. Enter used to confirm a candidate can also reach the unconditional commit handler at line 31 on browsers that deliver that keydown. The field should wait for composition to finish before settling the edit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no composition guard on idle or keyboard commits
- confidence: sure

## The Broken story keeps displaying its syntax error after the expression is repaired
- where: apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx:24 (Harness)
- scenario: In Broken, replace `(s) => s.col *` with `(s) => s.col * 80` and press Enter. The harness accepts the repaired source but keeps marking it invalid with the original syntax error. The error shown by the editable story should correspond to the committed expression.
- evidence: read
- severity: low
- fix:
- size: function
- cause: error fixture independent of committed source
- confidence: sure

## Files read

apps/playground/src/widgets/ExprInput/ExprInput.module.css
apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx
apps/playground/src/widgets/ExprInput/ExprInput.tsx
apps/playground/src/widgets/ExprInput/index.ts

<!-- done: 2 findings, files read: 4 -->
