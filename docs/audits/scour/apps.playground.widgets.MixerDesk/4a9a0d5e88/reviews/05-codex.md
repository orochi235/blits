## Hovering or selecting a strip hides the buses passing behind it
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.module.css:59 (strip hover and picked styles)
- scenario: Hover or select warm in the Lit story → its full-height hit rectangle paints an opaque surface over every bus in that column, including offset and glow, which warm does not tap. The horizontal buses should remain continuous while the strip is highlighted.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
- size: function
- cause: opaque highlight painted above bus layer
- confidence: sure

## Narrow live group brackets drop the weight even from their tooltip
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:95 (MixerDesk)
- scenario: Set Controls to lit at width 160 → the two-strip crossfade pair has 44 pixels of bracket width, and its visible text drops the live 1.00 weight. Hovering also only gives the label, so there is no way to read that group's weight in the desk.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: overflow fallback discards the weight
- confidence: sure

## The story retains an invisible selection when switching desks
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx:55 (Picking)
- scenario: Pick warm in the lit dataset, then switch Controls to crowded → the readout still says picked: warm although the displayed desk has no such item. The readout should clear the selection or show a valid item from the new desk.
- evidence: read
- severity: low
- fix:
- size: line
- cause: selection state survives dataset replacement
- confidence: sure

## Wide folded values spill out of their rule boxes onto the strips
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:83 (MixerDesk)
- scenario: A live offset bus has value "123456789.0, -123456789.0" → the fixed box reserves less than 94 pixels, and the end-aligned value draws left over the bus and the adjacent strip. The value should fit within its box or have a bounded display with the full value available separately.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unbounded text in a fixed-width rule box
- confidence: sure

## Keyboard users cannot clear a selection in the desk
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:46 (MixerDesk)
- scenario: Tab to warm and press Enter in the Lit story → the selection can be cleared with a pointer by clicking empty SVG space, but the keyboard handlers only select an item. A keyboard user should be able to perform the same clear action.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: deselection only has a pointer handler
- confidence: sure

## Label truncation can split an emoji and show a replacement glyph
- where: apps/playground/src/widgets/MixerDesk/layout.ts:72 (clipped)
- scenario: Use "Mixer 🎚️ A" as a bus label → the helper cuts after seven UTF-16 code units. That keeps the six-character prefix and half of the emoji's surrogate pair, so the visible label contains a replacement glyph. The cut should preserve whole characters.
- evidence: read
- severity: low
- fix:
- size: function
- cause: truncation counts UTF-16 code units
- confidence: sure

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 6 findings, files read: 6 -->
