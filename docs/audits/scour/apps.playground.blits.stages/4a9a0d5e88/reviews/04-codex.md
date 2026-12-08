## A dot's turn tick erases previously drawn subjects
- where: apps/playground/src/blits/stages/draw.ts:121 (dot)
- scenario: Give a later dot an offset that puts its turn tick over an earlier dot or its selection outline → destination-out removes those earlier pixels from the shared stage canvas, even when the later dot is translucent. The cutout should remove only the later dot's fill and leave earlier subjects visible underneath.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cutout composited against the shared canvas
- confidence: sure

## Pointer coordinates collapse on a narrow dot stage
- where: apps/playground/src/blits/stages/draw.ts:69 (dotsAt)
- scenario: Resize a three-column stage to 70 CSS pixels wide and move over the rendered last column at x=30 → the pointer reports column 0 instead of 2 because the layout uses a negative step and the pointer conversion rejects it. At 80 pixels all three columns coincide and only the first can be picked.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed padding consumes the layout extent
- confidence: sure

## Translucent colors are composited over the wrong theme accent
- where: apps/playground/src/blits/stages/draw.ts:91 (paint)
- scenario: Supply a theme accent of rgb(255, 255, 255) and paint a partially transparent color → the untouched dots use white, but the painted color's background is derived by parsing gb(255, 255, 255) as hexadecimal. Both paths should use the same white accent.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/stages/Stage.tsx
- size: function
- cause: CSS accent assumed to be six-digit hex
- confidence: sure

## Files read

apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts

<!-- done: 3 findings, files read: 3 -->
