## Highlighting a strip erases the buses beneath it
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.module.css:59 (.strip:hover .hit)
- scenario: Hover or select the Warm strip in the Lit story → its opaque hit rectangle paints over every horizontal bus in that column, including the buses Warm never taps. The highlight should preserve the continuous bus lines and their connections to the taps.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
- size: function
- cause: opaque hit rectangle paints after the buses
- confidence: sure

## Switching desk presets leaves the story pointing at an item that no longer exists
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx:56 (Picking)
- scenario: Select Warm in the Lit preset and switch the radio control to Crowded → the story still says `picked: warm` although all displayed IDs are `v0` through `v15`. Switching back also resurrects the old selection. The picker should clear a selection absent from the displayed desk.
- evidence: read
- severity: low
- fix:
- size: function
- cause: selection survives a change to an incompatible data set
- confidence: sure

## A narrow bracket silently hides its live weight
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:96 (MixerDesk)
- scenario: Open the Lit story at its default width of 360 → the crossfade pair's bracket has room for 12 characters and displays only a shortened label. Its title and accessible name also contain only the label, so the supplied weight of 1.00 cannot be read anywhere on the bracket. The current weight should stay available when the label is shortened.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: overflow fallback discards the numeric readout
- confidence: sure

## Position readouts can spill out of their rule boxes onto the bus
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:83 (MixerDesk)
- scenario: Show an offset bus whose folded value is `-123456.7, -123456.7` → the end-aligned text extends left of its fixed rule box into the bus area. Larger or longer values should remain readable without covering the wiring.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/MixerDesk/layout.ts, apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
- size: function
- cause: unbounded value text in a fixed-width box
- confidence: likely

## Wide strip labels can extend into the group bracket rows
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:146 (MixerDesk)
- scenario: Put a strip labeled `WWW MAX WIDTH` under a group → all 13 characters survive clipping, but the rotated text has only 78 pixels before it reaches the bracket rows. With wide glyphs it can draw over the bracket or take clicks intended for it. The rendered text should fit the strip label area.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/MixerDesk/layout.ts, apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
- size: function
- cause: character count used as a bound on rendered width
- confidence: likely

## Clipping a label can split an emoji into an invalid surrogate
- where: apps/playground/src/widgets/MixerDesk/layout.ts:72 (clipped)
- scenario: Render a strip named `Warm voice 😀 FX` → the 13-character cap slices after the high surrogate of the emoji and leaves a replacement glyph before the ellipsis. The label should truncate at a complete character boundary.
- evidence: read
- severity: low
- fix:
- size: function
- cause: truncation at a UTF-16 code-unit boundary
- confidence: sure

## Keyboard users cannot clear a selection
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:46 (MixerDesk)
- scenario: In the Lit story, tab to Warm and press Enter → the strip becomes selected. A pointer user can then clear the selection by clicking empty SVG space, but every keyboard handler only selects an item and the background has no keyboard equivalent. A keyboard user should be able to return to the initial unselected state.
- evidence: read
- severity: low
- fix:
- size: function
- cause: deselection is wired only to the background click
- confidence: sure

## Files read
apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 7 findings, files read: 6 -->
