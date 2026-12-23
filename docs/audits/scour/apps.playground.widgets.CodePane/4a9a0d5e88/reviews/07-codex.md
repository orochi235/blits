## Ctrl+Tab edits source in the focused editor
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:41 (CodePane key)
- scenario: With a callback selected, press Ctrl+Tab to switch browser tabs. In a browser that delivers the shortcut to the page, the handler cancels it and replaces the selection with two spaces. Modified browser navigation shortcuts should leave the draft alone.
- evidence: read
- severity: medium
- fix: apps/playground/test/codePane.test.ts
- size: line
- cause: Tab branch ignores navigation modifiers
- confidence: sure

## Tab indentation bypasses the textarea's native undo history
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:47 (CodePane key)
- scenario: Press Tab inside a callback, then use the browser's editing Undo shortcut. The indentation was inserted by a programmatic setRangeText after canceling the native event, so it has no native undo entry. Undo can skip the indentation and affect an earlier edit instead of reversing the last edit.
- evidence: read
- severity: medium
- fix: apps/playground/test/codePane.test.ts
- size: function
- cause: programmatic replacement outside native edit history
- confidence: likely

## A rejected draft's gutter marker points at unrelated text after lines move
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:58 (CodePane)
- scenario: Commit a callback with a diagnostic on line 2, then insert a blank line above it. The editor renders the live draft but still highlights line 2 and associates the previous diagnostic with that draft. The old position should be suppressed until validation runs again or tracked through the edit.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/draft.ts, apps/playground/test/codePane.test.ts
- size: function
- cause: diagnostic line is applied to a different text revision
- confidence: sure

## Files read

apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts
<!-- done: 3 findings, files read: 4 -->
