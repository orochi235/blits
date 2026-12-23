## Tab indentation bypasses the textarea's native undo history
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:47 (CodePane key handler)
- scenario: Select a line of code and press Tab, then press Ctrl+Z or Cmd+Z. Tab replaces the selection with two spaces through a programmatic value mutation. The replacement has no native undo entry, so the undo shortcut can skip it and undo an earlier edit instead of restoring the selected code.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: programmatic text replacement outside the native editing transaction
- confidence: likely

## Validation markers follow draft row numbers after the diagnosed text moves
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:58 (CodePane)
- scenario: A committed `at` function in PatchPanel has a diagnostic on line 2. While editing, insert a blank line above the fault. The textarea and gutter render the new draft immediately, but the old diagnostic still highlights row 2 even though the faulty text is now on row 3. The marker should be hidden until the current draft has been validated or tied to the diagnosed text.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: committed-source line numbers applied to uncommitted text
- confidence: sure

## The Controls story allows error lines with no corresponding gutter row
- where: apps/playground/src/widgets/CodePane/CodePane.stories.tsx:45 (Controls)
- scenario: With the default four-line source and six rows, enter an error in Controls and choose error line 7. The story displays a line-7 diagnostic with no line 7 to mark. The control should offer line numbers the sample can actually display in its current state.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: fixed diagnostic slider range independent of displayed lines
- confidence: sure

## Files read
apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts

<!-- done: 3 findings, files read: 4 -->
