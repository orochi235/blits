## Timing and Both can show stale rows on group boxes
- where: apps/playground/src/app/flowKey.ts:32 (flowKey)
- scenario: With the span fit preset paused at its start, change the fit span's duration from 2000 ms to 2100 ms without changing its order. Timing and Both build the new box detail, but the box's membership and lifecycle tone can stay the same, so both panels reuse the previous box and still display 2000 ms. The key also drops the box's params, so a weight edit that leaves the graph and tone unchanged can leave Both's weight row stale.
- evidence: read
- severity: medium
- size: line
- cause: incomplete box cache key
- confidence: sure

## Both applies a dragged position to an unrelated voice after opening a preset
- where: apps/playground/src/app/BothPanel.tsx:54 (BothPanel)
- scenario: In the marks and hits preset, drag the flash voice off to the side, then open span fit. Both pins that preset's unrelated flash voice to the old position inside its fit span box, because the saved coordinates use only voice:flash. Opening a separate composition should give its nodes their own layout. Undoing a deletion within the same composition can still restore the dragged position.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/App.tsx, apps/playground/src/app/DiagramTabs.tsx
- size: design
- cause: dragged positions shared across composition openings
- confidence: sure

## Opening a preset can leave Flow showing only an absent channel
- where: apps/playground/src/app/FlowPanel.tsx:26 (FlowPanel)
- scenario: In the default stagger wave preset, click the offset channel to open its fold, then choose marks and hits while Flow is visible. That preset has no offset writer, but the open leaves the old fold selected, so the new composition's Flow shows only “nothing writes offset” until the user clicks back. The fold should start over on an opening, as the score's folds do.
- evidence: read
- severity: low
- fix: apps/playground/src/app/App.tsx, apps/playground/src/app/DiagramTabs.tsx
- size: design
- cause: channel fold survives a composition opening
- confidence: sure

## Files read
apps/playground/src/app/BothPanel.tsx
apps/playground/src/app/DeskPanel.tsx
apps/playground/src/app/DiagramTabs.module.css
apps/playground/src/app/DiagramTabs.tsx
apps/playground/src/app/FlowPanel.module.css
apps/playground/src/app/FlowPanel.tsx
apps/playground/src/app/TimingPanel.tsx
apps/playground/src/app/flowKey.ts
apps/playground/src/app/useSize.ts

<!-- done: 3 findings, files read: 9 -->
