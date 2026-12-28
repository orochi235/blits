## Story errors regain a line after committing text they never validated
- where: apps/playground/src/widgets/CodePane/CodePane.stories.tsx:28 (Held)
- scenario: In Controls, set an error and line 2, replace the sample with a one-line expression, and blur. The line correctly disappears during editing, but committing relabels the old error as line 1 of the replacement, even though Controls never found the error in that text. ErrorOnLine2 has the same stale attribution through Harness and can name a line that no longer exists. The message should lose its line until it is associated with the replacement.
- evidence: read
- severity: low
- fix:
- size: function
- cause: static story errors paired with newly committed source
- confidence: sure

## Restoring the original visible text still commits CRLF source
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:26 (CodePane)
- scenario: Open a playground composition file whose function source contains CRLF. Type one character, undo it, and blur. The textarea returns to the same visible text and the error line logic also treats it as unchanged, but the input event stores LF text in the draft. The commit compares it to the original CRLF string and writes a composition edit even though the user undid the change.
- evidence: read
- severity: low
- fix:
- size: line
- cause: draft commit compares raw source to browser-normalized input
- confidence: sure

## Tab indentation has no native undo on the fallback path
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:21 (insert)
- scenario: In a browser or embedded webview that declines the deprecated insertText command, select a word and press Tab, then invoke the browser's Undo command. The fallback replaces the selection programmatically, and the synthetic input event informs React but creates no native undo entry. Undo cannot restore the selected word as it can on the insertText path.
- evidence: read
- severity: low
- fix:
- size: design
- cause: programmatic selection replacement bypasses native undo
- confidence: sure

## Files read

apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts
apps/playground/src/widgets/CodePane/lines.ts

<!-- done: 3 findings, files read: 5 -->
