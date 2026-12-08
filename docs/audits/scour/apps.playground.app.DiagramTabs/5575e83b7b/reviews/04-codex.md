## Lay out leaves nodes pinned while edit mode is on
- where: apps/playground/src/app/BothPanel.tsx:78 (BothPanel)
- scenario: Enable edit mode, drag a node, and click lay out → the button disappears but the node stays where it was dragged instead of returning to the automatic layout. Clearing positions leaves hold enabled, so FlowDiagram pins the node to its last rendered position.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: layout reset leaves the position fallback active
- confidence: sure

## Dragged positions retain deleted voice IDs indefinitely
- where: apps/playground/src/app/BothPanel.tsx:103 (BothPanel)
- scenario: Repeatedly add a voice, drag it in Both, then delete it → every newly generated voice ID and its coordinates stay in the page-level map. The map and the cost of copying it grow even with a fixed number of current voices and after the deleted voices leave undo history.
- evidence: read
- severity: low
- fix:
- size: function
- cause: drag cache only adds entries until manual reset
- confidence: sure

## Port labels omit groups rendered as boxes
- where: apps/playground/src/app/BothPanel.tsx:113 (BothPanel)
- scenario: Open Both on the Owner Fade preset and turn on edit and port labels → ordinary voice ports get their job names but the owner's box does not. Both supplies the same label callback for every ID, but FlowDiagram calls it only while building ordinary nodes, and Both represents a populated owner or span as a box.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: design
- cause: port labels only flow through ordinary node specs
- confidence: sure

## Diagram selection drops an empty ID accepted in a shared composition
- where: apps/playground/src/app/FlowPanel.tsx:78 (FlowPanel)
- scenario: Load a composition with one voice whose ID is the empty string and click its node → Flow passes the empty ID to the app as the selection, but renders a null diagram selection. Timing and Both make the same truthiness check, so the selected voice lacks its highlight in all three diagrams.
- evidence: read
- severity: low
- fix: apps/playground/src/app/TimingPanel.tsx, apps/playground/src/app/BothPanel.tsx
- size: line
- cause: truthiness check conflates empty string with null
- confidence: sure

## useSize keeps reporting a previous element's dimensions after detachment
- where: apps/playground/src/app/useSize.ts:11 (useSize)
- scenario: A caller keeps the hook mounted and conditionally removes its measured element after it has measured at 400 by 300 → the hook disconnects its observer but keeps returning 400 by 300 during the absence and until a replacement gets its first observation. The returned dimensions should describe the current ref target, or be null when there is none.
- evidence: read
- severity: low
- fix:
- size: function
- cause: measured size is not associated with the observed element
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
