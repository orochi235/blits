## Dragged layouts outlive the openings that undo and redo can reach
- where: apps/playground/src/app/DiagramTabs.tsx:42 (DiagramTabs)
- scenario: Open a preset, drag a node in Both, undo the opening, then open a different preset from that point. The discarded redo branch can no longer restore the first opening, but its positions remain in DiagramTabs for the rest of the session. Repeating the sequence accumulates layouts without a bound even though composition history is capped at 200 entries. The lay out button only replaces the current opening's map and even leaves its empty entry behind.
- evidence: read
- severity: low
- fix: apps/playground/src/app/useComposition.ts, apps/playground/src/app/App.tsx
- size: design
- cause: layout cache independent of opening history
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

<!-- done: 1 findings, files read: 9 -->
