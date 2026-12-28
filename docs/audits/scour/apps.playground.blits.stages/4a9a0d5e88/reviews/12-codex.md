## Resizing the stage leaves pointer weights centered at the old dot coordinate
- where: apps/playground/src/blits/stages/Stage.tsx:63 (Stage)
- scenario: In Bounded Glow, park the pointer over the canvas, then resize the browser so the stage width changes while the pointer stays still. The resize observer redraws the grid at the new pitch, but only a pointer event calls onPoint. Player keeps the old dot coordinate, so the highlight moves away from the pointer until the next pointer event.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pointer coordinates are converted only on pointer events
- confidence: sure

## A pointer press can select a subject that was hidden when the press began
- where: apps/playground/src/blits/stages/Stage.tsx:122 (Stage)
- scenario: On a touch device, tap two subjects placed on the same cell with the later subject initially transparent and an around-weighted opacity voice that reveals it at the pointer. The press runs point first. App's onPoint calls Player.point, which synchronously pulls into the same columns before pickAt runs. Picking sees the newly revealed top subject although the press landed on the lower one in the frame that was displayed.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pointer update mutates hit-test inputs before picking
- confidence: sure

## Clicking through a dot's notch picks the dot above it
- where: apps/playground/src/blits/stages/draw.ts:236 (pickAt)
- scenario: Use place to put two differently colored dots on the same cell and turn the later dot 180 degrees. Click just right of center, inside the lower dot's right-facing notch. The upper dot paints that point and should be picked. Click just left of center instead, inside the upper dot's left-facing notch. The lower dot paints that point, but pickAt returns the upper dot on both clicks because both points are inside its circular radius.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hit testing ignores the rotated notch
- confidence: sure

## A space drawn over a visible letter takes its click
- where: apps/playground/src/blits/stages/draw.ts:236 (pickAt)
- scenario: Set a letters stage to "A B" and use place to give A and the space the same cell, with B elsewhere. Click the visible A inside its nominal radius. The later space paints no glyph, but pickAt treats its full radius as a painted hit and selects the space for the inspector.
- evidence: read
- severity: low
- fix:
- size: function
- cause: glyph hit testing treats every letter as a filled disk
- confidence: sure

## Files read

apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts

<!-- done: 4 findings, files read: 3 -->
