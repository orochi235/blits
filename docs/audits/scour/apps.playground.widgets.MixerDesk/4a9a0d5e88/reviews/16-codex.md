## Bus labels can extend beyond the left edge and be cut off
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:104 (MixerDesk)
- scenario: A desk uses the bus label `ＷＷＷＷＷＷＷＷ` or an eight-character Japanese label at the normal UI font size → the count-based clip leaves the full string, but its glyphs exceed the 46 px between the right-aligned baseline anchor and the left edge. The SVG cuts off the start of the label. The visible label should fit its column, with the full label available on hover.
- evidence: read
- severity: low
- fix:
- size: line
- cause: character count used as a pixel-width limit
- confidence: likely

## Text measured in a hidden desk can stay unfitted after it is shown
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:30 (FittedText)
- scenario: A caller mounts a crowded desk in a tab styled with `display: none`, with the fonts already loaded, then shows the tab while leaving the desk props intact → the hidden measurement does not return a usable glyph width and nothing reruns the fit on reveal. A wide strip or bracket label can overrun its allotted space until the label or room changes. Showing the tab should produce the same fit as mounting it visible.
- evidence: read
- severity: low
- fix:
- size: function
- cause: no remeasurement when SVG text becomes measurable
- confidence: likely

## Right-aligned labels overflow their columns in an RTL page
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.module.css:8 (busLabel and value)
- scenario: Embed the Lit story desk in an Arabic or Hebrew page with `dir="rtl"` → SVG `text-anchor: end` follows the inherited direction, so the bus labels extend right from x=46 into the strip grid and the live values extend right from their anchors near the viewport edge. The layout still assigns their space to the left of those anchors. The labels and values should stay in their assigned columns.
- evidence: read
- severity: low
- fix:
- size: line
- cause: direction-relative text anchors with fixed left-to-right coordinates
- confidence: likely

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 3 findings, files read: 6 -->
