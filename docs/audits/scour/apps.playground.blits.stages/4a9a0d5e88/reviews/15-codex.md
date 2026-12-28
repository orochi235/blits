## Clicking through a dot’s notch picks the dot that left the opening
- where: apps/playground/src/blits/stages/draw.ts:236 (pickAt)
- scenario: Use a place expression to stack two differently colored dots, with the lower dot a little larger and the upper dot at its default rotation and zero glow. Click halfway along the upper dot’s right-hand notch. The lower dot is visible there because the upper path leaves the notch open, but the circular hit test returns the upper dot. The exposed lower dot should receive the click.
- evidence: read
- severity: low
- fix: none outside the cited file
- size: function
- cause: the dot hit test substitutes a solid disk for the notched outline
- confidence: sure

## Enlarged letters can be visible outside their pickable area
- where: apps/playground/src/blits/stages/draw.ts:236 (pickAt)
- scenario: Enter a wide glyph such as a full-width capital W in the letters stage and give it a scale of 2 or more. Click visible ink near an upper outer stroke, beyond the circular hit radius and the unscaled center fallback. The inspector clears the pick even though the click landed on the rendered letter. The glyph’s rendered footprint should be pickable at its authored place.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/stages/Stage.tsx
- size: function
- cause: text is drawn with font metrics and hit-tested using a dot radius
- confidence: likely

## A touch scroll starting on the stage changes the inspector selection
- where: apps/playground/src/blits/stages/Stage.tsx:122 (Stage)
- scenario: On a touch device, start a scroll gesture over a dot. The initial contact runs onPick immediately, then the browser takes over the pan and cancels the pointer sequence. The inspector remains on the new dot even though the gesture never completed a tap. A canceled press should preserve the selection.
- evidence: read
- severity: low
- fix: none outside the cited file
- size: line
- cause: selection commits on pointer down before the browser resolves the gesture
- confidence: sure

## Files read
apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts
<!-- done: 3 findings, files read: 3 -->
