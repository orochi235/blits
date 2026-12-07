## Crowded drops the owners and blends of the voices it combines
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:109 (Crowded.render)
- scenario: Open Crowded. The owner fade voices still name band as their owner, but the combined composition takes its groups from the first preset, so the band node and its ownership edges disappear. The diagram should preserve the imported voices' relationships when showing all presets together.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: only voices and levels are merged
- confidence: sure

## Clearing dragged positions leaves nodes pinned while editing
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:93 (FlowDiagram)
- scenario: In the Both panel, turn on editing, drag a node, and click “lay out.” The panel clears positions while keeping hold enabled. FlowDiagram immediately falls back to the same dragged coordinates in stood and marks the node pinned again. The reset should let layout place the nodes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: removed explicit pins revive as held positions
- confidence: sure

## Timing-colored edges ignore explicit named inputs
- where: apps/playground/src/widgets/FlowDiagram/edges.ts:30 (edgesOf)
- scenario: Pass an amber edge with timing: true and port: 'delay' targeting a node with a delay input. The generated edge leaves the target connector to automatic routing, so it can attach to a different port. The timing flag controls color and the explicit named input should still be honored.
- evidence: read
- severity: low
- fix:
- size: line
- cause: timing branch drops authored destination port
- confidence: sure

## Horizontal flow requests west ports that input rows remove
- where: apps/playground/src/widgets/FlowDiagram/edges.ts:14 (portsOf)
- scenario: Switch the crossfade Controls story to leftward flow. The edge leaving a weight or blend step requests its west compass port, but the step's left-hand amount row replaces that port. The router chooses a remaining port by direction and can use amount for the outgoing edge. The amount port should receive the parameter and the outgoing connection should leave on the flow axis.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx, apps/playground/src/widgets/FlowDiagram/style.ts
- size: function
- cause: fixed compass routing conflicts with implicit port replacement
- confidence: sure

## Removed nodes leave collapse entries behind for the component's lifetime
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:76 (FlowDiagram)
- scenario: Reuse a diagram while replacing its flow with successive graphs containing fresh node IDs. Collapse a card in each graph before advancing. Each departed ID stays in collapsed and is copied on every later toggle, so interaction cost and retained state grow even if the visible graph stays the same size.
- evidence: read
- severity: low
- fix:
- size: function
- cause: collapse state is never pruned against the current nodes
- confidence: sure

## FlowDiagram stories create unnamed mixes
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:22 (VIEWS)
- scenario: Open the Controls story in flow or both view. Its call to flowOf compiles a mix through outlineOf with no name and with listed: false, so the story's mix is absent from the debug panel. CLAUDE.md requires demos to name every mix for the panel.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/flow.ts, apps/playground/src/blits/outline.ts
- size: design
- cause: story uses an unlisted outline mix
- confidence: sure

## Files read
apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx
apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
apps/playground/src/widgets/FlowDiagram/edges.ts
apps/playground/src/widgets/FlowDiagram/index.ts
apps/playground/src/widgets/FlowDiagram/style.ts
apps/playground/src/widgets/FlowDiagram/types.ts

<!-- done: 6 findings, files read: 6 -->
