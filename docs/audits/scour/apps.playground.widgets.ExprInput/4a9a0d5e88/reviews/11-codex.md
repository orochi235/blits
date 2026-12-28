## Composition end after blur can submit the provisional expression before the final text arrives
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:81 (ExprInput)
- scenario: In an Enter-or-blur expression row, blur during Japanese IME conversion. When compositionend arrives before the textarea change that delivers the chosen candidate or rolls back canceled preedit, changed() immediately sends the last preedit text. For example, converting an identifier inside a quoted level name can make both the provisional and final strings valid expressions, so the parent receives an unintended edit before receiving the final one. Only the settled expression should be submitted.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: blur settlement reads the draft before the final input event
- confidence: likely

## Safari can treat the IME candidate-confirmation Enter as an expression submit
- where: apps/playground/src/widgets/ExprInput/ExprInput.tsx:49 (ExprInput)
- scenario: Use Enter to confirm a Japanese IME candidate in Safari. When Safari ends composition before dispatching the confirmation keydown, the composing ref is already false and isComposing can also be false even though the keyboard event carries the IME processing code 229. The field prevents default and submits the expression, including in SpecFields' Enter-or-blur rows, where accepting a candidate should leave the user free to keep editing.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: composition guard misses Safari's IME processing key
- confidence: likely

## The stagger stories show a compile error when the stagger is cleared
- where: apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx:11 (Harness)
- scenario: Clear the stagger field in the Valid story and press Enter. Harness compiles the empty string and displays an error. The Playground voice panel treats empty or whitespace-only stagger text as no stagger, so clearing the example field should leave it valid.
- evidence: read
- severity: low
- fix:
- size: line
- cause: story sends blank text directly to the expression compiler
- confidence: sure

## Files read
apps/playground/src/widgets/ExprInput/ExprInput.module.css
apps/playground/src/widgets/ExprInput/ExprInput.stories.tsx
apps/playground/src/widgets/ExprInput/ExprInput.tsx
apps/playground/src/widgets/ExprInput/index.ts

<!-- done: 3 findings, files read: 4 -->
