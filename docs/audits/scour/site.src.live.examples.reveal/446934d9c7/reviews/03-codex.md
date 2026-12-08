## Ending one touch clears the glow for a second touch still on a card
- where: site/src/live/examples/glow.ts:40 (demo setup pointerleave handler)
- scenario: On a touchscreen, put one finger on Channel and a second finger on Patch, then lift the first finger while keeping the second still. The first pointer's leave clears the shared hovered card and Patch fades despite the second pointer remaining on it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hover state is shared across pointer IDs
- confidence: sure

## Stopping the glow runner leaves its card row in the root
- where: site/src/live/examples/glow.ts:22 (demo setup)
- scenario: Call the exported runner with a root, call its returned stop function, then start it again with that root. The old row and its last drawn styles remain alongside the new cards. The demo helper promises to undo setup on stop, but this row has no registered cleanup. The gallery component clears the root separately.
- evidence: read
- severity: low
- fix:
- size: line
- cause: appended row has no teardown callback
- confidence: sure

## The reveal splits words across lines on narrow stages
- where: site/src/live/examples/reveal.ts:39 (demo setup)
- scenario: Narrow the stage until the phrase wraps. Each letter is a separate inline-block and the browser can break between adjacent letters, so a line can end partway through “effects” even when that word would fit whole on the next line.
- evidence: read
- severity: low
- fix:
- size: function
- cause: independently wrapped letters have no word-level grouping
- confidence: sure

## Stopping the reveal runner leaves its animated paragraph in the root
- where: site/src/live/examples/reveal.ts:38 (demo setup)
- scenario: Stop the exported runner while the letters are visible, then start it again on the same root. The old paragraph remains frozen alongside the new animation because stop never removes it. The gallery component clears the root separately.
- evidence: read
- severity: low
- fix:
- size: line
- cause: appended paragraph has no teardown callback
- confidence: sure

## Files read
site/src/live/examples/glow.ts
site/src/live/examples/reveal.ts

<!-- done: 4 findings, files read: 2 -->
