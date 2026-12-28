## Pointer-down can select a subject from a frame the user has not seen
- where: apps/playground/src/blits/stages/Stage.tsx:123 (Stage)
- scenario: On a three-column stage, use `place` to put two dots at column zero and give the later dot an opacity-zero patch weighted by `1 - around(0.5)`, targeting only that dot. The pointer starts at column one, so the lower dot is the visible target. On the first touch directly on column zero, the handler calls `onPoint` first, which synchronously pulls into the same `columns` through App's `player.point`. The hit test then returns the newly visible upper dot before the canvas paints it. The selection should use the displayed frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pointer update mutates hit-test inputs before selection
- confidence: sure

## A dot's transparent notch can steal a hit from the dot visible beneath it
- where: apps/playground/src/blits/stages/draw.ts:236 (pickAt)
- scenario: Use `place` to stack two dots and turn the upper one 180 degrees. Click within the upper dot's left-facing cutout, where the lower dot's fill shows through. The circular radius test accepts the upper dot first even though its path leaves that point empty. The lower dot should win before the center fallback.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: circular hit test ignores the rotated cutout
- confidence: sure

## A space can intercept clicks on a letter visible through it
- where: apps/playground/src/blits/stages/draw.ts:236 (pickAt)
- scenario: Enter `A B` and use the documented `place` expression to put the space in the same cell as A while leaving B in its own cell. Clicking A's ink near the cell center selects the later space. `fillText` paints no ink for the space, so A should win the painted-footprint check and the space should only be eligible through the center fallback.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: letter hit test treats blank glyphs as filled circles
- confidence: sure

## Files read
apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts

<!-- done: 3 findings, files read: 3 -->
