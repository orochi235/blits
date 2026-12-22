## Pointer weights miss letters moved off the baseline
- where: apps/playground/src/blits/stages/draw.ts:73 (dotsAt)
- scenario: Give a letter stage the place expression `s => [s.col, 1]` and use `around(0.5)` as a weight. Hover directly over a drawn letter. Its center is one row below the baseline, but the pointer always reaches the mix at row zero, outside the circle needed to affect that letter. The pointer conversion should invert the rendered row coordinate.
- evidence: read
- severity: medium
- size: line
- cause: letter pointer conversion discards vertical position
- confidence: sure

## A one-row or one-column dot grid discards authored displacement along that axis
- where: apps/playground/src/blits/stages/draw.ts:51 (dotsLayout)
- scenario: Make a 5-by-1 dot stage and set place to `s => [s.col, s.index % 2]`. The mix uses the alternating rows for spatial weights, but drawing and picking collapse the dots onto the centerline, and pointer movement always reports row zero. A single default row should be centered while retaining a nonzero scale for authored row coordinates and their pointer inverse.
- evidence: read
- severity: medium
- size: function
- cause: singleton grid axes use zero spacing for spatial conversion
- confidence: sure

## Files read

apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts

<!-- done: 2 findings, files read: 3 -->
