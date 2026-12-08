## IME confirmation and idle settling can commit unfinished composition text
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:30 (ExprInput)
- scenario: Edit a quoted string with a Japanese IME and press Enter to confirm a candidate, or pause at the candidate list for the idle interval. The keyboard handler can commit on the IME's Enter and the change handler arms the idle commit for intermediate text. Escape during composition also restores the entire expression instead of letting the IME cancel its candidate. The field should wait for composition to finish before applying its commit and revert shortcuts or settling.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: composition state is ignored by the keyboard and idle handlers
- confidence: sure

## Retyping a rejected expression after Escape cannot commit it again
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:32 (ExprInput)
- scenario: With prop value `A`, type `B` and commit. The caller rejects it and keeps `A`. Press Escape to restore `A`, then type `B` again after the caller is ready to accept it. Enter, blur and idle all suppress the fresh attempt because Escape only resets the visible draft and the draft hook still remembers `B` as sent.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/draft.ts
- size: function
- cause: reverting the draft preserves the last-sent deduplication state
- confidence: sure

## The Broken story still marks a corrected expression invalid
- where: apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx:19 (Harness)
- scenario: In the Broken story, complete `(s) => s.col *` as `(s) => s.col * 80` and press Enter. The story accepts the new value but keeps displaying `Unexpected token '}'` and leaves the field invalid. The displayed error should match the committed expression.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the harness updates the value but always passes the initial error
- confidence: sure

## The single-line editor removes significant newlines from expressions
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:38 (ExprInput)
- scenario: Paste an arrow function whose block has a `// stagger by column` comment on its own line before `return s.col * 80;`. The native text input strips the line breaks, so the comment swallows the return statement and closing brace. The widget commits invalid source even though the expression compiler accepts the original multiline function.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: single-line text input sanitizes expression source
- confidence: sure

## Files read

apps/playground/src/widgets/ExprInput/ExprInput.module.css
apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx
apps/playground/src/widgets/ExprInput/ExprInput.tsx
apps/playground/src/widgets/ExprInput/index.ts

<!-- done: 4 findings, files read: 4 -->
