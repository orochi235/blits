<!-- A broad documentation search surfaced archived audit excerpts after the initial findings were written. Treat this report as a review with incidental exposure to prior audits. -->

## The error stories attach an old diagnostic to newly committed text
- where: apps/playground/src/widgets/CodePane/CodePane.stories.tsx:14 (Harness)
- scenario: In ErrorOnLine2, insert a comment line above the reported line and blur. The mark disappears during editing, then returns on line 2 of the new source although the story never recalculated the error for that source. Controls has the same issue through Held, which can also move the old mark by clamping it. The diagnostic should keep its original source association across commits.
- evidence: read
- severity: low
- size: function
- cause: static diagnostics paired with mutable committed source
- confidence: sure

## Fallback Tab indentation can delete a selection without an undo step
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:21 (insert)
- scenario: In a browser where execCommand is unavailable or refuses insertText, select part of a function in the pane and press Tab. The fallback replaces the selected code with two spaces through setRangeText. Dispatching input can tell React about the replacement, but it does not record a native undo step, so Undo cannot reliably restore the selection's original text.
- evidence: read
- severity: low
- size: function
- cause: programmatic replacement bypasses native edit history
- confidence: likely

## JavaScript line separators can put the error mark on an unrelated editor row
- where: apps/playground/src/widgets/CodePane/CodePane.tsx:62 (CodePane)
- scenario: Paste an at expression with an actual U+2028 line separator, such as source made from the JavaScript string "s => {\u2028  @\n}", and commit it. The syntax parser reports line 2 for the invalid token. The textarea's LF-based numbering places the closing brace on row 2 and the token on row 1, yet CodePane marks row 2. The diagnostic should map the compiler's line to the editor row it identifies or omit the mark when it cannot do so.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/CodePane/lines.ts
- size: function
- cause: parser and textarea use different line boundaries
- confidence: likely

## Files read

apps/playground/src/widgets/CodePane/CodePane.module.css
apps/playground/src/widgets/CodePane/CodePane.stories.tsx
apps/playground/src/widgets/CodePane/CodePane.tsx
apps/playground/src/widgets/CodePane/index.ts
apps/playground/src/widgets/CodePane/lines.ts

<!-- done: 3 findings, files read: 5 -->
