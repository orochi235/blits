## Pointer weights on letters ignore the pointer's vertical position
- where: apps/playground/src/blits/stages/draw.ts:73 (dotsAt)
- scenario: On a letters stage with an `around(1)` weight, move the pointer straight up by two letter spacings from the center of a letter → the weight still sees the pointer on row zero and stays active. A letter moved to row two with `place` likewise cannot be centered in the circle by pointing at its drawn center. The pointer should use the same row coordinates as the drawing.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: letter pointer mapping hard-codes the row
- confidence: sure

## Custom dot placements collapse along any one-cell axis
- where: apps/playground/src/blits/stages/draw.ts:56 (dotsLayout)
- scenario: Set a dot stage to one row and enter a `place` expression returning `[s.col, s.col % 2]` → both rows of logical positions draw and pick at the same vertical coordinate, and the pointer always reports row zero. A one-row default grid should center row zero while still giving custom rows distinct positions in the same dot units that `around` reads.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: one-cell axes have zero coordinate scale
- confidence: sure

## Right-to-left text is laid out in reverse reading order
- where: apps/playground/src/blits/stages/draw.ts:91 (lettersLayout)
- scenario: Enter the Hebrew word שלום in the letters stage → the first letter, ש, appears at the left edge, and reading from right to left yields םולש. The visual order should follow the text's direction while each cell retains its original subject identity for selection and animation.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stages/Stage.tsx
- size: design
- cause: logical grapheme indices are used directly as left-to-right positions
- confidence: sure

## Coincident subjects pick the one underneath
- where: apps/playground/src/blits/stages/draw.ts:219 (pickAt)
- scenario: Give two differently colored dots the same custom place and use their default scale and opacity → the later dot covers the earlier one, but clicking their shared center selects the earlier dot because equal distances never replace the current pick. The visible dot should win when the distances tie.
- evidence: read
- severity: low
- fix:
- size: line
- cause: hit-test ties favor the opposite of paint order
- confidence: sure

## Files read

apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts

<!-- done: 4 findings, files read: 3 -->
