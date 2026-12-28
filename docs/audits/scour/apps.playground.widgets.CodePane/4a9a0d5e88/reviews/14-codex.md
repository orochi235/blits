## Restoring the displayed text of a CRLF value still commits an edit
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:26 (CodePane)
- scenario: Open a code value containing CRLF, type a character, delete it, then blur. The textarea supplies LF to the draft hook, which compares it with the original CRLF string and calls onCommit even though the displayed text is back to its starting value.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/CodePane/CodePane.tsx
- size: line
- cause: the draft hook compares normalized edits with an unnormalized value
- confidence: sure

## The line-error story attaches its old diagnostic to newly committed code
- where: apps/playground/src/widgets/CodePane/CodePane.stories.tsx:10 (Harness)
- scenario: In ErrorOnLine2, insert a blank line above the example and tab out. The mark disappears during editing but reappears on line 2 after commit, now pointing at the function declaration with the same old error. The error should lose its line once the text differs from the source of the diagnostic.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/CodePane/CodePane.stories.tsx
- size: function
- cause: the harness updates the committed text while retaining its fixed diagnostic line
- confidence: sure

## JavaScript line separators can put an error mark on a blank editor row
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:62 (CodePane)
- scenario: Paste a function containing U+2028 and then a syntax error after that separator, with no LF in the source. The playground compiler counts U+2028 as a source line break and reports line 2. CodePane counts one textarea line and applies the parser's line 2 to the second padded gutter row instead of the row containing the error.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/CodePane/CodePane.tsx, apps/playground/src/widgets/CodePane/lines.ts
- size: function
- cause: JavaScript source line numbers are used directly as textarea row numbers
- confidence: likely

## Files read

apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts
apps/playground/src/widgets/CodePane/lines.ts

<!-- done: 3 findings, files read: 5 -->
