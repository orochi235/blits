## Tab indents at the wrong position when the value prop contains CRLF line endings
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:27 (CodePane key)
- scenario: Supply `a\r\nbcd` as the value and press Tab between `b` and `c`. The textarea reports offset 3 in its LF-normalized text, but the handler slices the raw draft at offset 3, inserting before `b` instead.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: textarea offsets applied to unnormalized draft
- confidence: sure

## Modifier+Enter leaves the browser free to insert a newline after committing
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:23 (CodePane key)
- scenario: Change the code, then press Control+Enter in a browser that inserts a line break for that shortcut. The handler sends the current draft, the textarea then inserts a newline, and blur can send a second, unintended edit. The shortcut should commit without changing the text.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: commit shortcut leaves Enter's default action enabled
- confidence: likely

## IME confirmation can trigger a code commit before the composition finishes
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:23 (CodePane key)
- scenario: Use an input method that sends Control+Enter while composing text in a string or comment. The shortcut can submit the provisional draft while the IME is still active. Composition keystrokes should be left to the input method.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shortcut ignores composition state
- confidence: likely

## The gutter falls out of alignment at the bottom when the textarea has a horizontal scrollbar
- where: apps/playground/src/widgets/CodePane/CodePane.module.css:46 (gutter)
- scenario: Load multiline code with a long line in a browser with non-overlay scrollbars, resize the textarea shorter, and scroll to the bottom. The horizontal scrollbar takes height from the textarea's scrollport while the gutter still spans the full grid row. The gutter clamps the copied scrollTop before the textarea does, so the bottom line numbers and error mark sit above or below their corresponding source lines.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: different vertical scroll ranges for the gutter and textarea
- confidence: sure

## Tab indentation leaves the caret at the wrong position until the next frame
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:29 (CodePane key)
- scenario: Press Tab midway through a line and type before the next animation frame, for example when rendering is delayed. Updating the textarea's value can send its caret to the end, so the next edit lands there before the callback moves the caret back. The caret needs to be restored as part of applying the indentation.
- evidence: read
- severity: low
- fix:
- size: function
- cause: selection restoration deferred past the text update
- confidence: likely

## Escape releases Tab even after leaving and returning to the editor
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:59 (CodePane)
- scenario: Press Escape, click outside the pane, then click back into the code and press Tab to indent. The release flag survives the blur, so Tab moves focus away. A fresh focus session should restore the usual Tab behavior.
- evidence: read
- severity: low
- fix:
- size: line
- cause: keyboard release flag survives blur
- confidence: sure

## Files read

apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts

<!-- done: 6 findings, files read: 4 -->
