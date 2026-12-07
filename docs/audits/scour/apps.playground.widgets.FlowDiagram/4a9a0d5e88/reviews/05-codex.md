## A port tone change can leave an already visible dot painted in its previous color
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:126 (FlowDiagram)
- scenario: Keep the same flow and change a visible port's tone from flow to timing with a new portTone callback. The cached region keeps its original blue fill, although the callback now says the port is amber. DiagramView retains the port layer because portOptions keeps its identity, and the layer caches each region's computed fill while the participant generation holds.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stable port options leave cached paint valid across tone changes
- confidence: sure

## The portTone prop has no effect on a read-only diagram
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:157 (FlowDiagram)
- scenario: Supply portTone to show the timing ports in amber on a diagram without an onConnect handler. FlowDiagram drops portOptions and DiagramView defaults to its none mode, so no dots appear. DiagramView supports a paint-only port mode that can show the requested dots without enabling connections.
- evidence: read
- severity: low
- fix:
- size: line
- cause: port display tied to the connection handler
- confidence: sure

## A timing edge silently loses its explicit named input
- where: apps/playground/src/widgets/FlowDiagram/edges.ts:30 (edgesOf)
- scenario: Give a node an input named trigger and a FlowEdge with timing true and port set to trigger. The edge is amber, but its destination port is stripped and the layout picks its destination attachment. The documented named input should still be used.
- evidence: read
- severity: low
- fix:
- size: line
- cause: timing color used to gate explicit port forwarding
- confidence: sure

## The Crowded story drops the source presets' group and blend relationships
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:109 (Crowded.render)
- scenario: Open Crowded and inspect the voices from owner fade or blend. The copied voices still reference owner band and role tone, but the spread uses stagger wave as its base, so it supplies neither band nor the blend preset's tone blend. FlowOf drops the undeclared owner edges and has no blend signal to wire. Those preset voices appear with different wiring from their source diagrams.
- evidence: read
- severity: low
- fix:
- size: function
- cause: combined composition copies voices without their dependencies
- confidence: sure

## Clearing dragged positions leaves those positions pinned while hold is on
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:93 (FlowDiagram)
- scenario: In the playground's Both tab, turn on edit, drag a node, then click lay out while still editing. The caller clears positions, but FlowDiagram immediately falls back to the saved dragged coordinates and pins the node there again. The reset should send those nodes back through layout.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/BothPanel.tsx
- size: function
- cause: hold treats previously explicit positions as fallback layout positions
- confidence: sure

## Collapsing nodes retains every collapsed ID even after its node is deleted
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:76 (FlowDiagram)
- scenario: In a long-lived editor, add a node, collapse it, delete it, and repeat with fresh IDs. The set keeps every deleted ID and copies them on every new collapse. Reusing one of the IDs also opens the replacement in the old node's collapsed state.
- evidence: read
- severity: low
- fix:
- size: function
- cause: collapse state is never reconciled with current nodes
- confidence: sure

## Horizontal flow edges request compass ports removed by named input rows
- where: apps/playground/src/widgets/FlowDiagram/edges.ts:10 (portsOf)
- scenario: In Controls, select the crossfade preset and right direction. A weight step has a left-side amount row, so diagramScene removes the default west port. The ordinary incoming edge still asks for west and falls back to a facing port, which can attach it at amount alongside the parameter edge. With left direction the ordinary outgoing edge has the same missing-west problem. The flow path should retain its own axial attachment.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx, apps/playground/src/widgets/FlowDiagram/style.ts
- size: function
- cause: authored compass endpoints disagree with named row port geometry
- confidence: sure

## The edge ID prefix can still produce a scene ID already used by a node
- where: apps/playground/src/widgets/FlowDiagram/edges.ts:19 (idOf)
- scenario: Render nodes a, b and edge:link with an edge named link from a to b. All IDs are distinct in the public Flow input, but the edge becomes edge:link and diagramScene throws because that scene ID already names a node.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: function
- cause: fixed edge prefix assumes the same prefix is reserved in public node IDs
- confidence: sure

## An uncommitted layout can become the position history used by hold
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:118 (FlowDiagram)
- scenario: A parent starts a transition that changes the flow with hold off. FlowDiagram computes positions for the new graph, then a sibling suspends before the transition commits. An urgent update enables hold on the still-visible old graph. The shared ref already contains coordinates from the uncommitted layout, so surviving nodes can jump instead of staying where they were last displayed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: render writes committed position history into a shared ref
- confidence: likely

## Files read

apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx
apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
apps/playground/src/widgets/FlowDiagram/edges.ts
apps/playground/src/widgets/FlowDiagram/index.ts
apps/playground/src/widgets/FlowDiagram/style.ts
apps/playground/src/widgets/FlowDiagram/types.ts

<!-- done: 9 findings, files read: 6 -->
