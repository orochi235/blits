## Pointer down can pick a subject from a frame the user has yet to see
- where: apps/playground/src/blits/stages/Stage.tsx:123 (Stage)
- scenario: Pause a composition with overlapping authored places and an `around` weight that enlarges the later-painted dot. Tap the visible edge of the earlier dot with no preceding pointer move at that location. If the tap enlarges the later dot enough to cover the point, the inspector opens on the later dot even though the earlier dot covered the point on the canvas when tapped.
- evidence: read
- severity: medium
- size: function
- cause: pointer-down callback mutates the live draw columns before hit testing
- confidence: sure

## Keyboard users cannot pick a stage subject for the inspector
- where: apps/playground/src/blits/stages/Stage.tsx:117 (Stage)
- scenario: Open a multi-subject composition and navigate with Tab. The canvas has no focus target or keyboard selection control, so a keyboard user cannot change the inspector from the initial subject to another one.
- evidence: read
- severity: medium
- size: function
- cause: pointer-only subject selection on a non-focusable canvas
- confidence: sure

## Resting dots cover neighboring centers on a dense grid
- where: apps/playground/src/blits/stages/draw.ts:53 (frameOf)
- scenario: Set the stage to 64 columns and use the width seam to make it 240 px wide. Adjacent centers are about 2.54 px apart while the resting radius is 3 px. At the first dot's center the next dot paints over it and wins the click. Resting dots should fit their grid cells and be individually pickable at their centers.
- evidence: read
- severity: medium
- size: line
- cause: minimum radius exceeds half the grid step
- confidence: sure

## A dot's transparent notch can steal a click from the dot visible through it
- where: apps/playground/src/blits/stages/draw.ts:236 (pickAt)
- scenario: Use the composition's `place` hook to put a later-painted dot just left of the center of an earlier dot, with no offset or turn. Click the earlier dot's center through the later one's open notch. Paint leaves the earlier dot visible there, but the circular hit test selects the later dot.
- evidence: read
- severity: low
- size: function
- cause: circular hit test includes the cutout omitted by the dot path
- confidence: sure

## A space can take a click from an overlapping visible letter
- where: apps/playground/src/blits/stages/draw.ts:236 (pickAt)
- scenario: Use the letters stage with text `A B` and a `place` hook that puts the space directly on the A. Clicking the A's center selects the space for the inspector. The space paints no glyph and should not win the painted-footprint pass over the visible letter.
- evidence: read
- severity: low
- size: function
- cause: letter picking uses scale and opacity as a proxy for glyph coverage
- confidence: sure

## Files read

apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts

<!-- done: 5 findings, files read: 3 -->
