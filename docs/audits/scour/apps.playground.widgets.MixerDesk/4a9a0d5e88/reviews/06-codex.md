## Narrow live groups lose their entire visible label
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:153 (MixerDesk)
- scenario: In the playground, put one voice in a group named Solo, pick a stage subject to light the desk, and narrow the panel until the strip reaches the 24 px minimum pitch. A group at level 1 shows only “1.00”. The same bracket shows part of its name when unlit, and a live bracket should retain a visible cue to its identity. The available 20 px yields a three-character budget, while the padded level consumes five before the widget attempts to fit any text.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: The numeric readout consumes the full character budget before text fitting.
- confidence: sure

## Read-only desks expose buttons that do nothing
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:47 (MixerDesk)
- scenario: Render a desk as a static diagram with its required desk and width props and omit onSelect. Every strip and group still enters the tab order and is announced as a toggle button. Space and Enter are cancelled but do nothing. The static diagram should expose its labels without presenting unavailable actions.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
- size: function
- cause: Interactive semantics and styling are assigned without checking for a selection handler.
- confidence: sure

## Bus names with a common prefix become indistinguishable
- where: apps/playground/src/widgets/MixerDesk/MixerDesk.tsx:97 (MixerDesk)
- scenario: Supply buses named “Position X” and “Position Y” with the same rule, and tap them from different strips. Both rows are rendered as “Positio…” and neither exposes the full bus name in a tooltip or accessible label. The viewer should be able to tell which channel each strip feeds.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: The bus label is discarded after clipping, with no full-text fallback.
- confidence: sure

## Files read
apps/playground/src/widgets/MixerDesk/MixerDesk.module.css
apps/playground/src/widgets/MixerDesk/MixerDesk.stories.tsx
apps/playground/src/widgets/MixerDesk/MixerDesk.tsx
apps/playground/src/widgets/MixerDesk/index.ts
apps/playground/src/widgets/MixerDesk/layout.ts
apps/playground/src/widgets/MixerDesk/types.ts
<!-- done: 3 findings, files read: 6 -->
