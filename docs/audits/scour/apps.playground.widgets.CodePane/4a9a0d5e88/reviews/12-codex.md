## Restoring a CRLF draft still commits an edit
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:26 (CodePane)
- scenario: Open a patch whose source uses Windows CRLF endings. Type a character and delete it, then leave the pane. The textarea reports LF endings after the edits. The gutter and error logic recognize the restored text as unchanged, but the commit logic compares it against the raw CRLF source and writes a new source even though the user restored the original text.
- evidence: read
- severity: low
- fix:
- size: function
- cause: draft commits compare raw line endings while the textarea normalizes them
- confidence: sure

## The line-two error story can mark a blank row after a commit
- where: apps/playground/src/widgets/CodePane/CodePane.stories.tsx:19 (Harness)
- scenario: In ErrorOnLine2, replace the sample with the single-line expression `(phase) => ({ glow: phase })` and commit. The story keeps the original line-two diagnostic and highlights gutter row 2, which is only padding below the source. The sample diagnostic's original location no longer applies to the edited source.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed diagnostic location paired with editable committed source
- confidence: sure

## Pasted Unicode line separators can leave a compiler error without its gutter mark
- where: apps/playground/src/widgets/CodePane/lines.ts:5 (lineCount)
- scenario: Paste an `at` expression containing six U+2028 LINE SEPARATOR characters between the opening of a function body and an invalid token on the seventh JavaScript source line, then commit. The syntax-error path in `apps/playground/src/blits/expr.ts` counts those separators and can report line 7. CodePane counts the source as one line and creates only its six default gutter rows, so the message names line 7 without any corresponding gutter mark.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/CodePane/CodePane.tsx
- size: function
- cause: compiler diagnostics and gutter numbering count different line separators
- confidence: sure

## Files read

apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts
apps/playground/src/widgets/CodePane/lines.ts

<!-- done: 3 findings, files read: 5 -->
