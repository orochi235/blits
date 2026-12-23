## A native edit back to the original text can be lost after Tab indentation
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:47 (CodePane)
- scenario: In the Clean story, place the caret and press Tab, then select all and paste the exact original text in one edit. The textarea displays the original text, but Cmd/Ctrl-Enter or blur can commit the version with the added spaces. React tracks changes through its value setter. setRangeText bypasses that setter, and the controlled render sees the desired text already in the DOM and skips assigning it. The paste then matches React's old tracked value, so React suppresses onChange and the draft still contains the spaces.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: native range replacement bypasses React's value tracker
- confidence: sure

## Editing above an error moves the code but leaves the error marker on the old line
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:58 (CodePane)
- scenario: In the Patch panel, commit a function that reports an error on its second line, then insert a newline before the failing code without committing. The gutter highlights line 2 of the new draft even though the fault was reported for line 2 of the committed text and the failing text now appears on line 3. The pane should avoid marking a draft line with a diagnostic from a different source revision.
- evidence: read
- severity: low
- fix:
- size: function
- cause: committed diagnostics rendered against editable draft line numbers
- confidence: sure

## Files read

apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts
<!-- done: 2 findings, files read: 4 -->
