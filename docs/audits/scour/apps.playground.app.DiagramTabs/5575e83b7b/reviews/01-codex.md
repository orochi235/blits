## Lay out leaves dragged nodes in place while editing
- where: apps/playground/src/app/BothPanel.tsx:80 (BothPanel)
- scenario: Enable edit, drag a node, and click lay out → the cleared position map falls back to the node's last drawn position because hold is still true. The node stays where it was dragged, and the button disappears instead of restoring the automatic layout.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: layout reset keeps the widget's position hold active
- confidence: sure

## Both retains obsolete drag positions across composition changes
- where: apps/playground/src/app/BothPanel.tsx:29 (BothPanel)
- scenario: Drag nodes, then load another preset without reloading the page → a node with a reused ID inherits the previous composition's coordinates. Entries for vanished nodes also stay in the module map, keeping lay out visible even when the current diagram has no pins and accumulating as distinct dragged IDs are added and removed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: page-wide position map keyed only by node ID
- confidence: sure

## Diagram background clicks cannot clear the shared selection
- where: apps/playground/src/app/DeskPanel.tsx:37 (DeskPanel)
- scenario: Select a voice strip in Desk, then click the empty SVG background → MixerDesk emits null to clear the selection, but DeskPanel drops it and the strip and voice editor stay selected. Flow, Timing, and Both also discard their widgets' null selections even though the parent supports clearing.
- evidence: read
- severity: low
- fix: apps/playground/src/app/DiagramTabs.tsx, apps/playground/src/app/FlowPanel.tsx, apps/playground/src/app/TimingPanel.tsx, apps/playground/src/app/BothPanel.tsx
- size: function
- cause: panel adapters filter out deselection
- confidence: sure

## A nonnumeric stagger result can crash the Flow panel
- where: apps/playground/src/app/FlowPanel.tsx:27 (FlowPanel)
- scenario: Author a stagger such as `() => ({ valueOf: () => { throw new Error("bad delay"); } })` and show Flow → evaluating the function succeeds, but stampDelays coerces its return value with Number outside the expression guard. The exception escapes the panel render instead of showing a bad or missing grid value while leaving the editor usable.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stamps.ts
- size: function
- cause: unchecked numeric coercion during diagram rendering
- confidence: sure

## Flow's stagger grid ignores the level slider values used on replay
- where: apps/playground/src/app/FlowPanel.tsx:27 (FlowPanel)
- scenario: Set a voice's stagger expression to `(s) => s.index * level("gap")(s)`, with an authored gap level of 10, then move the gap slider to 30 and rebuild or replay the composition → the player applies 30 to its new mix before playback, while Flow's grid and spread still evaluate the authored value of 10.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/stamps.ts
- size: function
- cause: delay preview uses authored levels and ignores player overrides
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
