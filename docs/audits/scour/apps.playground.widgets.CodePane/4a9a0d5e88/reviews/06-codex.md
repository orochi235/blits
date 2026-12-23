## Tab can replace selected code without an undo step
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:47 (CodePane key)
- scenario: Select an expression and press Tab in Chrome. The handler replaces the entire selection with two spaces using setRangeText. That programmatic edit bypasses the native undo stack, so Ctrl+Z cannot reliably restore the selected expression as the last edit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: programmatic replacement bypasses native edit history
- confidence: likely

## Uncommitted edits can move the error highlight onto unrelated code
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:58 (CodePane)
- scenario: In ErrorOnLine2, insert a newline above the first line without blurring or committing. The original second line moves to line 3, while the gutter marks line 2 and the message still reports line 2. The diagnostic should identify the text it was computed for or stop marking a line while that diagnostic is stale.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: committed diagnostic rendered against draft line numbers
- confidence: sure

## Imported code with CR line endings loses its gutter numbering
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:50 (CodePane)
- scenario: Open a composition through the JSON file loader with a function patch whose at string contains eight lines separated by escaped CR characters. The loader accepts the string and the textarea displays eight lines after browser newline normalization. The gutter counts one source line and renders only the minimum number of rows, leaving source lines unnumbered until an edit normalizes the draft.
- evidence: read
- severity: low
- fix:
- size: line
- cause: line count uses raw text while textarea normalizes CR
- confidence: sure

## Long error tokens can force a narrow pane beyond its allotted width
- where: apps/playground/src/widgets/CodePane/CodePane.module.css:66 (.error)
- scenario: Set the Controls story width to 200 and enter a diagnostic containing a long unbroken identifier. The error contributes the full token's min-content width to the pane's implicit grid column, widening the editor past its container. The diagnostic should wrap within the available width.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unbreakable diagnostic in an auto-sized grid track
- confidence: sure

## Files read
apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts
<!-- done: 4 findings, files read: 4 -->
