## Vertical pointer movement on the letter stage never moves an around circle vertically
- where: apps/playground/src/blits/stages/draw.ts:73 (dotsAt)
- scenario: Use a letters composition with subjects on different rows via place and an around circle driven by the pointer → pointing at a letter on row 1 sends row 0 to the player, so the circle stays on the baseline instead of following the pointer to the displayed row.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: letter coordinate conversion discards the vertical coordinate
- confidence: sure

## A one-row or one-column dot stage ignores placement along that axis
- where: apps/playground/src/blits/stages/draw.ts:37 (axis)
- scenario: Set a dots stage to three columns and one row, then use place code `(s) => [s.col, s.col / 4]` to stagger the three dots vertically → all three still draw and pick on the centerline because dotsLayout multiplies the custom row by zero. The player uses the actual staggered rows for around, but dotsAt also sends row zero everywhere, so the pointer cannot reach the displaced rows in those coordinates.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: singleton-axis spacing collapses custom positions and pointer coordinates
- confidence: sure

## Files read
apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts

<!-- done: 2 findings, files read: 3 -->
