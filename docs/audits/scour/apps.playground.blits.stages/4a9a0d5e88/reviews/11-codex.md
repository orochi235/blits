## Clicking a scaled letter can miss its visible glyph
- where: apps/playground/src/blits/stages/draw.ts:235 (pickAt)
- scenario: On the letters stage, put a wide glyph such as `漢` at scale 2 in a cell with a 40 px resting radius. Its 144 px font draws ink near the corners outside the 80 px hit circle. Click that ink outside the 60 px resting fallback → the inspector clears or picks a neighbor instead of picking the visible letter. This also applies with zero offset.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: letter hit test uses the dot radius
- confidence: likely

## A dot's notch can intercept clicks on the dot visible beneath it
- where: apps/playground/src/blits/stages/draw.ts:236 (pickAt)
- scenario: Use `place` to stack two same-size dots, set their turns to 180° and 0° respectively, and click just right of their shared center inside the top dot's notch. The lower dot shows through, but the higher-index dot wins the circular hit test → the inspector picks the dot whose ink is absent there.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hit test ignores the cutout and rotation
- confidence: sure

## A tap can pick against a pointer-driven pose that has never been painted
- where: apps/playground/src/blits/stages/Stage.tsx:123 (Stage)
- scenario: On a touch screen, stack two dots with `place` and use an `around`-weighted voice to hide the top one when the pointer reaches their shared center. With the pointer away, the top dot is visible. Tap that dot without a prior move event → the pointer-down handler runs `onPoint`, and App's `player.point` synchronously pulls the updated opacity into the same columns. Picking then skips the top dot and selects the lower one even though the top dot was the one shown at tap time.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pointer input mutates the columns before hit testing
- confidence: sure

## Files read
apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts

<!-- done: 3 findings, files read: 3 -->
