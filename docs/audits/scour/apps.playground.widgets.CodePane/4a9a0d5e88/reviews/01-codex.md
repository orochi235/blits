## Tab indentation can replace the wrong characters in CRLF source
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:27 (CodePane)
- scenario: Load a value of `one\r\ntwo`, place the caret before `two`, and press Tab before making any other edit. The textarea reports offset 4 in its LF-normalized value, but the handler inserts the spaces between the carriage return and newline in the draft. The spaces should go before `two`.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: DOM selection offsets applied to unnormalized source
- confidence: sure

## Escape can release Tab across separate focus visits
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:58 (CodePane)
- scenario: Press Escape, click another field without pressing Tab, then click back into the editor and press Tab to indent. The previous visit's Escape still bypasses indentation and moves focus out. The release should expire when focus leaves the textarea.
- evidence: read
- severity: low
- fix:
- size: line
- cause: keyboard release state survives blur
- confidence: sure

## Editor shortcuts can run during IME composition
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:23 (CodePane)
- scenario: While an IME composition is active, use a keyboard sequence that delivers Ctrl+Enter to the textarea as part of composition. The handler commits the draft at that point, even though the composition can still change the text. The editor should wait for composition to finish before acting on its commit shortcut.
- evidence: read
- severity: low
- fix:
- size: line
- cause: shortcut handler ignores composition state
- confidence: likely

## A horizontal scrollbar can misalign the gutter at the bottom
- where: apps/playground/src/widgets/CodePane/CodePane.module.css:44 (CodePane gutter)
- scenario: With non-overlay scrollbars, enter a long line and enough lines to scroll after resizing the textarea shorter. Scroll vertically to the bottom. The horizontal scrollbar reduces the textarea's vertical viewport while the gutter still spans the full row, so the gutter reaches its scroll limit first and the final line numbers sit below their corresponding code.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/CodePane/CodePane.tsx
- size: function
- cause: gutter and textarea have different scroll viewport heights
- confidence: sure

## Deferred Tab caret restoration can override a newer selection
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:29 (CodePane)
- scenario: Press Tab in the middle of the draft, then move the caret with the mouse before the next animation frame. The pending callback moves the caret back to the indentation site and discards the newer selection. The click should determine where typing resumes.
- evidence: read
- severity: low
- fix:
- size: function
- cause: deferred selection update uses a stale offset
- confidence: sure

## Files read

apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts

<!-- done: 5 findings, files read: 4 -->
