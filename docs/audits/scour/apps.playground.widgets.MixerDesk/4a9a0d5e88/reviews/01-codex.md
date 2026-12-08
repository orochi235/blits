## Selecting a strip breaks the visible bus lines through its column
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.module.css:64 (.strip.picked .hit)
- scenario: Select the warm strip in Lit → its opaque highlight is painted over every horizontal bus line in that column, including buses it does not tap. The buses should remain continuous when a strip is highlighted.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
- size: design
- cause: strip highlights paint above the bus layer
- confidence: sure

## A group loses its live weight when its label needs the same space
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:95 (MixerDesk)
- scenario: Open Lit at its default width of 360 → the two-strip crossfade pair has room for 12 characters, so its visible text drops the 1.00 weight and its tooltip contains only the name. The live weight should remain available when the label is shortened.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: overflow fallback discards the weight from every representation
- confidence: sure

## Switching desk presets leaves the story reporting an invisible selection
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx:56 (Picking)
- scenario: Select warm in the lit Controls preset, then switch to crowded → the heading still reports warm even though the new desk has no such strip or group. Switching back also resurrects that selection. The story should clear a selection that is absent from the current desk.
- evidence: read
- severity: low
- fix:
- size: line
- cause: selection state survives desk replacement without validating the id
- confidence: sure

## Keyboard users cannot clear the story's selection
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:46 (MixerDesk)
- scenario: In Lit, tab to a strip and press Enter → the strip is selected. A pointer user can return the story to “picked: none” by clicking the SVG background, but the strip and group keyboard handlers only select IDs. Clearing should also be available from the keyboard.
- evidence: read
- severity: low
- fix:
- size: function
- cause: null selection is emitted only by the background click handler
- confidence: sure

## Truncation can display a replacement glyph inside a name
- where: apps/playground/src/widgets/MixerDesk/layout.ts:71 (clipped)
- scenario: Give a bus the label `Level 🎚️ Live` → the seven-code-unit prefix keeps only the emoji's high surrogate, so the visible name contains a replacement glyph before the ellipsis. Truncation should keep complete characters.
- evidence: read
- severity: low
- fix:
- size: function
- cause: truncation slices UTF-16 code units
- confidence: sure

## Repeated bus IDs make a tap look stronger than its meter
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:156 (MixerDesk)
- scenario: Supply a strip with `taps: ['scale', 'scale']` and `level: 0.5` → two circles with the same key are drawn at the same junction. Their fills composite to 75% opacity while the meter shows 50%. One junction should show the strip's given weight.
- evidence: read
- severity: low
- fix:
- size: line
- cause: one circle is rendered per array entry instead of per bus
- confidence: sure

## Long bus readouts spill out of the rule box
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:83 (MixerDesk)
- scenario: Render a folded offset of `12345678.0, -12345678.0` → the right-aligned readout has roughly 89 pixels before the left edge of the rule box, and the text extends left over the last strip column. The full value should be available without crossing into the strip.
- evidence: read
- severity: low
- fix:
- size: function
- cause: folded readout is rendered with no width constraint
- confidence: sure

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 7 findings, files read: 6 -->
