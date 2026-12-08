## Lay out leaves dragged nodes pinned until edit mode is turned off
- where: apps/playground/src/app/BothPanel.tsx:80 (BothPanel)
- scenario: Enable edit mode, drag a node, and press “lay out” while still editing. The button clears explicit positions, but the diagram uses its last rendered positions as fallback for every node because hold is still true. The button disappears even though the custom layout has not been reset.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: layout reset preserves the position fallback
- confidence: sure

## Dragged positions survive deletion and carry over to unrelated compositions
- where: apps/playground/src/app/BothPanel.tsx:29 (module-level dragged)
- scenario: Drag a voice in Both, then load a different composition with the same voice ID. The new composition inherits the first composition's coordinates. Distinct IDs from deleted voices and previously loaded compositions also remain in the module map as new positions are added, with no bound across the page session.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/DiagramTabs.tsx, apps/playground/src/app/App.tsx
- size: design
- cause: page-wide position storage keyed only by node ID
- confidence: sure

## Port labels omit groups that are drawn as boxes
- where: apps/playground/src/app/BothPanel.tsx:113 (BothPanel)
- scenario: Give an owner or span a child so Both draws it as a box, then enable edit and port labels. Labels appear on ordinary voice nodes, but the group's weight, start and end ports get no labels. The port label callback is only used for ordinary nodes in FlowDiagram, while the box is built as a cluster without label metadata for the ports.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: design
- cause: port-label metadata is only applied to ordinary nodes
- confidence: sure

## Both's editing controls and instructions overflow a narrow diagram column
- where: apps/playground/src/app/FlowPanel.module.css:8 (.crumbs)
- scenario: In Both, enable editing and drag a node so “lay out” appears, then narrow the diagram column. The edit toggle, port-label toggle, reset button and instructions are packed into one flex row, and the toggle labels cannot wrap. When the column is narrower than their combined minimum widths, the controls or instructions spill beyond the pane instead of wrapping within it.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: nonwrapping toolbar with fixed minimum content widths
- confidence: sure

## Clicking the diagram background fails to clear the shared selection
- where: apps/playground/src/app/TimingPanel.tsx:30 (pick)
- scenario: Select a voice in Timing and click blank canvas. The diagram's selection becomes empty and emits null, which the panel discards. The voice editor and score stay selected, and switching away and back highlights the voice again. Flow and Both discard the same event. Desk discards the null emitted by MixerDesk's background click, leaving its highlight selected as well.
- evidence: read
- severity: low
- fix: apps/playground/src/app/FlowPanel.tsx, apps/playground/src/app/BothPanel.tsx, apps/playground/src/app/DeskPanel.tsx, apps/playground/src/app/DiagramTabs.tsx
- size: function
- cause: controlled selection callbacks discard deselection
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

<!-- done: 5 findings, files read: 9 -->
