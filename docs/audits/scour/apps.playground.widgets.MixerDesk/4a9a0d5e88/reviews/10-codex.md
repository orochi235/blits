## A narrow group loses its visible name when the desk lights up
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:154 (MixerDesk)
- scenario: Add a group holding one voice on a crowded desk, then pick a stage subject. At the 24 px pitch, the bracket has 20 px of room and a three-character text budget. The ordinary weight suffix " 1.00" consumes that entire budget, so the visible group name becomes just "1.00". The named bracket should remain identifiable when the live weight appears.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: weight readout takes priority over the entire group label
- confidence: sure

## Read-only desks expose focusable buttons that cannot act
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:47 (MixerDesk)
- scenario: Render the exported widget with its required desk and width props, omitting the optional onSelect callback. Tab still stops at every voice and group and assistive technology announces each as a button, but pointer and keyboard activation silently do nothing. A read-only rendering should leave those items out of the interactive tab order.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
- size: function
- cause: interactive attributes and handlers are unconditional
- confidence: sure

## Text fitting stays stale when the font metrics change
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:28 (FittedText)
- scenario: Mount a desk while its UI font is loading, with a label that fits in the fallback font but exceeds its space in the final font. When the font loads, the label keeps its unfitted rendering and can extend into the bracket row or past the rule box. Text and room are unchanged, so the effect never remeasures the final glyphs.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fitting is invalidated only by text and room
- confidence: likely

## Files read

apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts

<!-- done: 3 findings, files read: 6 -->
