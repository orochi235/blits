## Clearing dragged positions while hold is active does not re-layout the diagram
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:93 (FlowDiagram)
- scenario: Enable edit in the Both panel, drag a node, and click “lay out” → the caller clears positions, but the widget pins the node to the just-recorded dragged position through stood. The button disappears while the diagram stays in the dragged arrangement.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: drag overrides are copied into the hold cache and restored after removal
- confidence: sure

## Timing edges silently discard explicitly named destination ports
- where: apps/playground/src/widgets/FlowDiagram/edges.ts:30 (edgesOf)
- scenario: Provide an edge with timing: true and port: 'threshold' into a node with a threshold input → the edge is laid out using automatic endpoints and may meet a compass port instead of the named input. The FlowEdge contract describes timing as coloring and port as the destination input.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: the timing branch discards the whole port mapping
- confidence: sure

## Edge spec IDs can collide with valid node IDs
- where: apps/playground/src/widgets/FlowDiagram/edges.ts:19 (idOf)
- scenario: Give a node the ID 'edge:link' and an edge the ID 'link' → both get the scene ID 'edge:link', and diagramScene rejects the duplicate. The widget accepts string IDs for each and should render both.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: function
- cause: an edge prefix is assumed to reserve a namespace among arbitrary node IDs
- confidence: sure

## The Crowded story drops ownership and blend connections from the source presets
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:109 (Crowded render)
- scenario: Open Crowded to inspect edge crossings → it includes the owner fade voices but omits their band group, so flowOf emits owner references with no node to connect to and diagramScene filters those edges. The blend preset's tone role also loses its blend definition, so its signal and blend steps are missing. Both sets of connections contribute to the crowding the story is intended to show.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: only voices and levels are merged into the first preset
- confidence: sure

## Collapse state retains IDs after their nodes leave the diagram
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:79 (FlowDiagram)
- scenario: In a mounted FlowDiagram, collapse a node and replace the flow with one using new node IDs. Repeat with successive compositions → the collapsed set continues to retain every removed node's ID and gets copied on every toggle, even when the current diagram stays the same size.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: the collapse set is never pruned against the current flow
- confidence: sure

## Changing a visible port's tone can leave its old color cached
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:126 (FlowDiagram)
- scenario: Keep the same flow and connection callback, show a blue port, then change portTone so the same visible port returns 'timing' → the scene generation and port layer stay the same. The diagram caches the already painted region for that generation, so the dot remains blue until the cache is invalidated.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: the stable port options hide paint changes from the region cache
- confidence: sure

## Named inputs can alias compass ports
- where: apps/playground/src/widgets/FlowDiagram/style.ts:75 (rowsOf)
- scenario: Give a node an input named 'n' and connect an edge to that named input → the left row port and the north compass port both use 'n'. The compass port precedes the row port in the diagram's port list, so the authored edge resolves to the compass midpoint instead of the named row.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/edges.ts
- size: function
- cause: named inputs use raw IDs in the compass port namespace
- confidence: sure

## Files read

apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx
apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
apps/playground/src/widgets/FlowDiagram/edges.ts
apps/playground/src/widgets/FlowDiagram/index.ts
apps/playground/src/widgets/FlowDiagram/style.ts
apps/playground/src/widgets/FlowDiagram/types.ts

<!-- done: 7 findings, files read: 6 -->
