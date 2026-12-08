## The gutter marks an error even when the editor has no error
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:40 (CodePane)
- scenario: Set the Controls story's error line to 2 and leave the error text empty, or clear an existing error message while retaining its line. Line 2 is still styled as erroneous while the field reports no error. Clearing the error should clear its gutter mark.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: gutter styling checks the line independently of the error
- confidence: sure

## Tab indentation uses the wrong offsets for CRLF text
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:28 (CodePane)
- scenario: Open a value containing `a\r\nb`, put the caret in front of `b`, and press Tab before typing anything else. The textarea reports offset 2 in its LF-normalized value, but the handler inserts spaces at offset 2 of the original prop-derived draft, between CR and LF. The spaces should land before `b` on the second line.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: DOM selection offsets applied to unnormalized draft text
- confidence: sure

## The commit shortcut leaves the textarea's Enter action enabled
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:23 (CodePane)
- scenario: In a browser where Ctrl+Enter inserts a line break in a textarea, edit the snippet and press Ctrl+Enter. The handler commits the current draft and the default Enter action then adds a line break to the editor, which can be sent on blur as another edit. The shortcut should commit without changing the text.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: commit shortcut does not prevent the default edit
- confidence: likely

## A modifier key can cancel Escape's promised Tab exit
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:22 (CodePane)
- scenario: Press Escape, then press and release Shift, then press Tab. Shift clears the release flag and Tab inserts spaces. The next Tab should move focus out as advertised by the handler's Escape behavior.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: release flag is cleared by unrelated keydowns
- confidence: sure

## The gutter cannot match the textarea's scroll range with a horizontal scrollbar
- where: apps/playground/src/widgets/CodePane/CodePane.module.css:46 (.gutter)
- scenario: On a system with scrollbars that occupy layout space, enter several lines with one long enough to produce a horizontal scrollbar, resize the textarea shorter, and scroll to the bottom. The scrollbar reduces the textarea's text viewport but the gutter still spans the full grid row. Its scrollTop clamps before the textarea reaches bottom, so the last visible code lines and their numbers no longer align.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/CodePane/CodePane.tsx
- size: function
- cause: gutter height tracks the outer row instead of the textarea scroll viewport
- confidence: likely

## Deferred Tab caret placement can overwrite a newer selection
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:29 (CodePane)
- scenario: Press Tab mid-line and move the caret with a click or an arrow key before the next animation frame, for example when rendering is throttled. The queued callback then moves the caret back to the indentation point, discarding the user's newer caret movement. Caret placement for the edit should happen before subsequent input is handled.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: unconditional asynchronous selection write
- confidence: sure

## Files read

apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts

<!-- done: 6 findings, files read: 4 -->
