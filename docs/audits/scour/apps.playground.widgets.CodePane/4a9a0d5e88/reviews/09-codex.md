## Tab indentation bypasses native undo
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:47 (CodePane key)
- scenario: Select an expression in a patch and hit Tab, then use the textarea's normal Undo shortcut → the programmatic replacement does not create a native undo entry for the removed expression, so Undo can skip that edit or do nothing. Replacing the selection with indentation should be undoable like typing spaces.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: programmatic range replacement bypasses the native edit history
- confidence: likely

## The gutter marks an old diagnostic against edited source
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:58 (CodePane)
- scenario: In a patch with a committed error on line 2, insert a blank line at the beginning of the draft → the faulty expression moves to line 3 while the pane highlights line 2 and still exposes the old diagnostic as the current textarea error. The diagnostic should refer to the source it was computed for.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: committed-source diagnostics rendered against an uncommitted draft
- confidence: sure

## The forward keyboard exit is undiscoverable from the editor
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:41 (CodePane key)
- scenario: Focus a playground code field with the keyboard and press Tab to advance → the field inserts spaces on every attempt. Escape followed by Tab works, but neither the visible field nor its accessible description discloses that exit sequence.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: intercepted focus navigation with an undocumented escape sequence
- confidence: sure

## Imported CR-only source has too few gutter numbers
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:50 (CodePane)
- scenario: Open a composition file with a seven-line fit code string containing escaped CR line separators → the textarea normalizes the separators to visible newlines, while the gutter counts only LF and renders the FitSteps minimum of three numbers. The count should match the source displayed in the textarea.
- evidence: read
- severity: low
- fix:
- size: line
- cause: textarea and gutter use different newline normalization
- confidence: sure

## Files read

apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts

<!-- done: 4 findings, files read: 4 -->
