## IME candidate selection can commit unfinished expression text
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:29 (ExprInput)
- scenario: While composing a Japanese identifier or string literal, pause on the candidate list or press Enter to accept a candidate. The idle timer or Enter handler can send intermediate text to the parent, where it can create an undo entry, show a compile error, or run a live expression. The field should commit only after the IME has finished composing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Commit handlers ignore composition state
- confidence: likely

## Escape restores the accepted text but leaves the rejected draft's error visible
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:32 (ExprInput)
- scenario: Start with a valid anchor, enter malformed JSON, and press Enter. AnchorRow keeps the accepted value and supplies a parse error. Press Escape and the input displays the valid anchor again, but the parse error and invalid state persist, even after blur. The restored anchor should display without the discarded draft's error.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AnchorRow.tsx, apps/playground/src/app/SpecFields.tsx
- size: function
- cause: Reverting text leaves the parent's rejected-draft error active
- confidence: sure

## Mobile keyboard assistance can alter case-sensitive expression text
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:44 (ExprInput)
- scenario: On a phone with automatic sentence capitalization, type a lowercase identifier such as `s` at the start of an empty expression. The keyboard can insert `S`, which changes how the expression resolves the identifier. The code field should request literal text entry so that this keyboard behavior stays off.
- evidence: read
- severity: low
- fix:
- size: line
- cause: Expression input leaves automatic capitalization enabled by default
- confidence: likely

## Files read

apps/playground/src/widgets/ExprInput/ExprInput.module.css
apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx
apps/playground/src/widgets/ExprInput/ExprInput.tsx
apps/playground/src/widgets/ExprInput/index.ts

<!-- done: 3 findings, files read: 4 -->
