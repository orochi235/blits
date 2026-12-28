## Both keeps positions for openings that can no longer be reached
- where: apps/playground/src/app/DiagramTabs.tsx:45 (DiagramTabs)
- scenario: Drag a node, open another preset, and drag again. After enough openings the bounded composition undo history evicts older openings, or a new edit after Undo discards the redo branch. The position maps for those unreachable openings stay in dragged for the life of DiagramTabs. Each new opening that receives a drag can grow the map, and even lay out only replaces that opening's value with an empty map.
- evidence: read
- severity: low
- fix: apps/playground/src/app/useComposition.ts, apps/playground/src/app/edits.ts
- size: design
- cause: position cache has no history eviction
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
