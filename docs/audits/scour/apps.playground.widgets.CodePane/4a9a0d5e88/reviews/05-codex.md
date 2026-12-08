## Tab indents at the wrong offset in code supplied with CRLF line endings
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:28 (CodePane key handler)
- scenario: Mount the pane with "foo\r\nbar", place the caret before "bar", and press Tab before making any other edit → the textarea reports offset 4 in its normalized value, but the handler inserts spaces into the unnormalized draft at offset 4, between "\r" and "\n", creating an extra line instead of indenting "bar".
- evidence: read
- severity: medium
- fix:
- size: line
- cause: textarea selection offsets applied to a different newline representation
- confidence: sure

## Escape changes the first Tab after leaving and re-entering the editor
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:58 (CodePane)
- scenario: Press Escape, click another field, then click back into the code pane and press Tab → focus moves away again instead of indenting, because blur commits the draft but leaves the Escape flag set across focus sessions.
- evidence: read
- severity: low
- fix:
- size: line
- cause: Escape release flag survives blur
- confidence: sure

## Gutter line numbers drift at the bottom of a resized editor
- where: apps/playground/src/widgets/CodePane/CodePane.module.css:46 (.gutter)
- scenario: Paste several lines, including a long unwrapped line, shrink the textarea vertically with its resize handle, and scroll to the bottom in a browser with a non-overlay horizontal scrollbar → the gutter's taller scroll viewport clamps the copied scrollTop before the textarea reaches its own limit, so the last numbers sit below their corresponding code lines.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/CodePane/CodePane.tsx
- size: function
- cause: gutter and textarea have different vertical scroll ranges
- confidence: likely

## The commit shortcut also allows the browser to insert a newline
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:23 (CodePane key handler)
- scenario: Edit a draft and press Ctrl+Enter in a browser that inserts a newline for that chord → the keydown commits the text, then the textarea's default edit inserts a newline and leaves another pending change that blur can commit.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: commit shortcut leaves the keydown default action enabled
- confidence: likely

## Files read

apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts

<!-- done: 4 findings, files read: 4 -->
