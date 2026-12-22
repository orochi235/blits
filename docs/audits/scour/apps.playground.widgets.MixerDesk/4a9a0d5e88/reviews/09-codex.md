## A live one-voice group loses its visible name on a narrow desk
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:154 (MixerDesk)
- scenario: Group one voice and select a stage subject to light the desk. At minimum strip pitch the bracket is 20 px wide, giving it room for three characters by the estimate. The level suffix ` 1.00` takes all of that budget and the bracket changes from an abbreviated name to just `1.00`. Preserve a visible group label when the live level appears.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the level suffix can exhaust the entire label budget
- confidence: sure

## Fitted text keeps its initial measurement after font metrics change
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:28 (FittedText)
- scenario: Open a desk while the theme's Oswald webfont is still loading. A voice label that exceeds 78 px in the fallback font is assigned a fixed `textLength`. If the condensed face makes the same label narrower than 78 px, it is still forced to span 78 px, stretching the glyphs. In the reverse case a label that initially fit can overflow. It should be measured against the font that is actually displayed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: text fitting depends on string and room but omits changes in font metrics
- confidence: likely

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 2 findings, files read: 6 -->
