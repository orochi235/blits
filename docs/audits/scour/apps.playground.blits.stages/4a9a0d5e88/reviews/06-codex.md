## Letter-stage pointer circles cannot follow the pointer vertically
- where: apps/playground/src/blits/stages/draw.ts:73 (dotsAt)
- scenario: Set a letter composition's place to `(s, t) => [s.col, 2]` and give a voice weight `around(1)`. Hover directly over the moved letter. The renderer puts it two dot steps below center and the mix plots it at row 2, but the pointer reports row 0 everywhere, so the voice stays outside the circle even at the glyph's center.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stages/draw.ts
- size: function
- cause: letter pointer conversion hardcodes row zero
- confidence: sure

## A one-row or one-column dot stage ignores placement on that axis
- where: apps/playground/src/blits/stages/draw.ts:36 (axis)
- scenario: Set a dot stage to four columns and one row, then set place to `(s, t) => [s.col, s.index % 2]`. The mix gets distinct rows, but all dots remain vertically centered and picking uses those collapsed positions. The documented place expression should move odd-indexed dots down by one dot step, with pointer conversion using that same spacing.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stages/draw.ts
- size: function
- cause: singleton axes have zero coordinate scale
- confidence: sure

## Files read

apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts

<!-- done: 2 findings, files read: 3 -->
