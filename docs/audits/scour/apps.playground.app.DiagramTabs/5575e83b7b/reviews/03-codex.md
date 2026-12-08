## Lay out leaves dragged nodes in place while editing
- where: apps/playground/src/app/BothPanel.tsx:80 (BothPanel)
- scenario: Enable Edit, drag a node, then click Lay out with Edit still enabled. The button clears the explicit positions and disappears, but FlowDiagram uses its last drawn positions for every node because hold is still true. The button should run the layout again.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: layout reset leaves position fallback active
- confidence: sure

## Both keeps obsolete drag positions across compositions
- where: apps/playground/src/app/BothPanel.tsx:29 (BothPanel)
- scenario: Drag a node in Both, then load a different preset that reuses its ID. The unrelated node is pinned to the previous composition's coordinates. Deleted IDs also stay in the map, so repeatedly loading and dragging compositions with fresh IDs grows the map until reload or a manual reset. Positions should survive tab switches for the current composition and stop affecting unrelated nodes.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/DiagramTabs.tsx, apps/playground/src/app/App.tsx
- size: design
- cause: module-scoped positions keyed only by node ID
- confidence: sure

## A wide desk can expand past the diagram column instead of scrolling inside it
- where: apps/playground/src/app/DiagramTabs.module.css:6
- scenario: Open Desk on a composition with many strips in a narrow window. MixerDesk gives its SVG a minimum width based on strip count. The scroll wrapper can shrink, but its min-content contribution still reaches the nested grids' implicit auto columns, so those columns can widen to the SVG's width. The desk should scroll inside the available diagram column.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/FlowPanel.module.css
- size: line
- cause: implicit columns have intrinsic minimum widths
- confidence: likely

## Clicking empty desk space leaves the selected strip highlighted
- where: apps/playground/src/app/DeskPanel.tsx:37 (DeskPanel)
- scenario: Select a voice strip, then click the empty SVG background. MixerDesk emits null to clear selection, but DeskPanel drops the event and continues passing the previous voice as selected. The highlight should clear when the desk reports a cleared selection.
- evidence: read
- severity: low
- fix: apps/playground/src/app/DiagramTabs.tsx
- size: function
- cause: dropped deselection event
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

<!-- done: 4 findings, files read: 9 -->
