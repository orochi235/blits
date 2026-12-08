## A dot’s rotation tick erases previously painted subjects and selection outlines
- where: apps/playground/src/blits/stages/draw.ts:121 (dot)
- scenario: In the Bounded Glow preset, adjacent dots can overlap, especially when the pointer scales them up. A later dot’s tick uses destination-out on the shared canvas, so it cuts through the earlier dot, glow, or pick outline wherever the tick overlaps them. A cutout in the later dot should reveal the earlier drawing underneath.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: erasing on the shared canvas instead of within the dot
- confidence: sure

## Narrow dot stages draw separate columns but report the same pointer coordinate for all of them
- where: apps/playground/src/blits/stages/draw.ts:69 (dotsAt)
- scenario: If the Pointer Glow stage is squeezed to 70 CSS pixels wide, dotsLayout draws its ten columns from x=40 to x=30. Moving the pointer across those visible columns always sends x=0 to the around circle because the horizontal spacing is negative. Pointer coordinates should track the displayed columns. The same mismatch applies vertically below 80 pixels.
- evidence: read
- severity: low
- fix:
- size: function
- cause: layout permits negative spacing but pointer conversion discards it
- confidence: sure

## Authored black renders as the theme accent
- where: apps/playground/src/blits/stages/draw.ts:92 (paint)
- scenario: Give a subject a fully weighted ink cue with color 0x000000. toHex returns zero for that opaque black pose, and cssColor substitutes the theme accent. An explicitly painted black pose should render black while an unwritten pose should still use the accent.
- evidence: read
- severity: medium
- fix: apps/playground/test/draw.test.ts
- size: line
- cause: a valid RGB value doubles as the unwritten-color sentinel
- confidence: sure

## CSS accent colors outside six-digit hex give partial color poses the wrong underlay
- where: apps/playground/src/blits/stages/draw.ts:91 (paint)
- scenario: Supply base rgb(255, 255, 255) and fade in a red ink pose at half coverage. Canvas accepts that palette string for an unwritten pose, but paint parses gb(255, 255, 255) as base 16 and passes NaN to toHex. The fade fails to blend over white, so an equivalent palette expressed as #ffffff produces a different result.
- evidence: read
- severity: low
- fix:
- size: function
- cause: CSS color string treated as six-digit hex without normalization
- confidence: sure

## A device pixel ratio change can leave the stage at the old backing resolution
- where: apps/playground/src/blits/stages/Stage.tsx:59 (Stage)
- scenario: Move a static stage from a 1× display to a 2× display with the same CSS canvas bounds and color scheme. While the frame and other draw dependencies stay unchanged, the CSS resize observer and color scheme listener have no change to report. The existing backing buffer is stretched until another draw is triggered. The stage should resize its backing buffer when the device pixel ratio changes.
- evidence: read
- severity: low
- fix:
- size: function
- cause: device pixel ratio is sampled on redraw but does not trigger one
- confidence: sure

## Files read

apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts

<!-- done: 5 findings, files read: 3 -->
