## Both's “lay out” button leaves nodes pinned while editing
- where: apps/playground/src/app/BothPanel.tsx:80 (BothPanel)
- scenario: Enable edit, drag a voice away from its automatic position, and click “lay out” without leaving edit. The button clears the explicit positions, but `hold={editing}` makes FlowDiagram fall back to its last positions and pin the nodes there. The diagram should lay out immediately.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reset clears explicit positions but leaves layout hold active
- confidence: sure

## The Desk drops the mixer's background deselection
- where: apps/playground/src/app/DeskPanel.tsx:37 (DeskPanel)
- scenario: Select a strip or bracket, then click empty space inside the desk SVG. MixerDesk explicitly emits null to clear the selection, but DeskPanel discards it, so the selected item and its editor stay selected. App's selection handler already accepts null.
- evidence: read
- severity: low
- fix: apps/playground/src/app/DiagramTabs.tsx
- size: line
- cause: selection callback filters out null
- confidence: sure

## Both retains coordinates for deleted voices indefinitely
- where: apps/playground/src/app/BothPanel.tsx:103 (BothPanel)
- scenario: Add a voice, drag it in Both, delete it, and repeat. Each new voice gets a fresh ID. The next drag copies the entire module-level map, including every deleted voice, so the map can keep growing even when the composition has only one voice at a time. Deleting the last positioned voice also leaves a “lay out” button for a layout with no dragged nodes.
- evidence: read
- severity: low
- fix:
- size: function
- cause: dragged positions are only added or cleared wholesale
- confidence: sure

## Both's port label toggle omits owner and span boxes
- where: apps/playground/src/app/BothPanel.tsx:113 (BothPanel)
- scenario: Open the Span Fit preset, enable editing and turn on “port labels.” The span has editable ports, but FlowDiagram applies the callback only to ordinary nodes and builds the group's cluster separately without labels. The group ports should show their jobs just like the voice ports.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: design
- cause: label callback is applied only to ordinary nodes
- confidence: sure

## Three diagram views lose the highlight for an empty-string ID
- where: apps/playground/src/app/FlowPanel.tsx:78 (FlowPanel)
- scenario: Load a valid shared composition with a voice whose ID is the empty string and select the voice in Flow, Timing, or Both. Picking its `voice:` node forwards the empty string to App and opens the editor, but each panel converts that selection to null when rendering the diagram. The voice should stay highlighted.
- evidence: read
- severity: low
- fix: apps/playground/src/app/TimingPanel.tsx, apps/playground/src/app/BothPanel.tsx
- size: line
- cause: truthiness check on a nullable string ID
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
