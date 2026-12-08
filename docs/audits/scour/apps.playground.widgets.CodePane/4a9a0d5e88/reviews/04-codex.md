## Tab can splice the wrong characters in code with Windows line endings
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:28 (CodePane key)
- scenario: Open a value of "a\r\nbc", put the caret immediately after "b", and press Tab before making any other edit. The textarea reports offset 3 in its LF-normalized value, but the draft still contains CRLF. The splice inserts spaces before "b" and the caret lands after "b", instead of inserting and stopping immediately after the original caret position. Lone-CR values also render extra textarea lines that the LF-only gutter count misses.
- evidence: read
- severity: medium
- size: function
- cause: raw draft and normalized textarea use different offsets
- confidence: sure

## Tab leaves the caret at the end of the textarea until the next frame
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:29 (CodePane key)
- scenario: Put the caret before the first character of a multiline draft, press Tab, and deliver another Tab keydown before the next animation frame. Updating the controlled textarea value moves the DOM caret to the end, so the second Tab can insert at the end instead of beside the first indentation.
- evidence: read
- severity: low
- size: function
- cause: caret restoration deferred past the input event
- confidence: likely

## A gutter row can remain marked when no error is displayed
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:40 (CodePane)
- scenario: In the Controls story, set errorLine to 2 and leave the error text empty, or clear the text after setting both controls. The message and invalid state disappear while line 2 stays highlighted as an error.
- evidence: read
- severity: low
- size: line
- cause: gutter highlight ignores error presence
- confidence: sure

## Escape can disable indentation on a later visit to the editor
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:58 (CodePane)
- scenario: Press Escape in the textarea, click another control, then click back into the textarea and press Tab. The old Escape still releases Tab, moving focus away when the user is trying to indent in the new editing session.
- evidence: read
- severity: low
- size: line
- cause: pending Tab release survives blur
- confidence: sure

## The gutter runs out of scroll range before the textarea does
- where: apps/playground/src/widgets/CodePane/CodePane.module.css:46 (.gutter)
- scenario: With non-overlay scrollbars, enter several lines including one wider than the editor, resize the textarea shorter, and scroll to the bottom. The horizontal scrollbar reduces the textarea's visible height while the gutter still uses the full grid row. The gutter clamps the copied scrollTop before the textarea reaches its bottom, so line numbers drift out of alignment near the end.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/CodePane/CodePane.tsx
- size: function
- cause: gutter viewport ignores horizontal scrollbar height
- confidence: likely

## Files read

apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts

<!-- done: 5 findings, files read: 4 -->
