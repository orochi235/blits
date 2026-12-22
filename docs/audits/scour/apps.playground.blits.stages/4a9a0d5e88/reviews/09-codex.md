## Pointer weighting on a letter stage ignores vertical distance
- where: apps/playground/src/blits/stages/draw.ts:73 (dotsAt)
- scenario: Use the playground's "around the pointer" weight on a letter stage and move straight up from a letter → the reported stage point stays on row zero, so the weight stays the same even as the pointer gets farther from the letter. With a place expression that moves the letter down a few rows, pointing directly at its new center still reports row zero.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the letter coordinate conversion hard-codes the row
- confidence: sure

## Place expressions cannot move dots along a one-cell grid axis
- where: apps/playground/src/blits/stages/draw.ts:56 (dotsLayout)
- scenario: Set a dot stage to one column and apply the documented place expression `(s, t) => [s.col + Math.sin(t / 500), s.row]` → its returned column varies but the dot remains centered horizontally because the column step is zero. Pointer weighting likewise always reads column zero, while the player uses the placed column for the subject.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: singleton axes use zero spacing for both layout and pointer coordinates
- confidence: sure

## Growing a dot can make its visible edge unpickable
- where: apps/playground/src/blits/stages/draw.ts:219 (pickAt)
- scenario: Preview the bounded-glow preset with a dot at its authored scale of 1.6 and click on the filled left edge 1.55 base radii from its center → the click misses because the hit radius stays at 1.5 base radii. The visible dot should pick there even when its offset is zero.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stages/Stage.tsx
- size: function
- cause: the hit radius ignores the rendered scale
- confidence: sure

## Coincident places select the subject underneath the one drawn on top
- where: apps/playground/src/blits/stages/draw.ts:219 (pickAt)
- scenario: Use a place expression that moves two opaque, differently colored dots to the same place, then click their center → the lower index wins the distance tie, although the higher index was painted last and is the visible dot at that point.
- evidence: read
- severity: low
- fix:
- size: line
- cause: distance ties use the opposite priority from paint order
- confidence: sure

## Files read

apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts

<!-- done: 4 findings, files read: 3 -->
