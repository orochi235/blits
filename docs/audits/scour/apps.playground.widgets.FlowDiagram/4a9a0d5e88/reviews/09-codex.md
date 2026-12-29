## Bounded outlines draw the same cutoff for different bounds
- where: apps/playground/src/widgets/FlowDiagram/foldOutlines.ts:146 (foldOutlineFor)
- scenario: In the playground, change the opacity multiply rule's bounds from [0, 1] to [0, 0.5]. The inset stamp updates but the outline and its internal lines stay identical. Both outlines depict a symmetric 20% trim, although the outline's sample multiply output already fits [0, 1] and [0, 0.5] cuts only its upper end.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: design
- cause: bound presence selects fixed geometry
- confidence: sure

## Bounded sum and multiply outlines show no lines gathering at either cutoff
- where: apps/playground/src/widgets/FlowDiagram/foldOutlines.ts:112 (outline)
- scenario: Open a flow with the default bounded opacity multiply channel. Of the five evenly spaced input lines, only one falls in the lowest 20% and only one in the highest 20%. Each reaches its own output endpoint, so neither cutoff has converging lines as the bounded outline promises.
- evidence: read
- severity: low
- size: function
- cause: sampling too sparse for the cutoff regions
- confidence: sure

## Controls keeps displaying a selected node after it leaves the graph
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:44 (Controlled)
- scenario: Select the warm voice in the crossfade preset, then switch the preset control to stagger wave. The story still displays the old picked ID and passes it as the selection, although stagger wave has no such voice. The selection should clear when its node disappears.
- evidence: read
- severity: low
- size: function
- cause: selection state survives graph replacement without validation
- confidence: sure

## Releasing one pin under hold discards every retained position
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:128 (DrawnFlowDiagram)
- scenario: Use hold, drag two nodes, then remove just one node from the positions map while updating the flow. The remaining explicit pin stays put, but all nodes whose positions were retained by hold are sent through layout again. A partial release should preserve the positions of the other surviving nodes.
- evidence: read
- severity: medium
- size: function
- cause: any removed pin invalidates the entire previous layout
- confidence: sure

## A timing edge silently drops its parameter routing
- where: apps/playground/src/widgets/FlowDiagram/edges.ts:43 (edgesOf)
- scenario: In a vertical diagram, set param on an edge without a named input so it enters the target from the west, then set timing to color it amber. The edge now gets no toPort and may enter on the flow axis. FlowEdge documents timing as a color choice and param as a side-routing choice, but the combination cannot express both.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/types.ts
- size: design
- cause: timing styling flag selects a separate routing branch
- confidence: sure

## Files read

apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx
apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
apps/playground/src/widgets/FlowDiagram/crowded.ts
apps/playground/src/widgets/FlowDiagram/edges.ts
apps/playground/src/widgets/FlowDiagram/foldOutlines.ts
apps/playground/src/widgets/FlowDiagram/index.ts
apps/playground/src/widgets/FlowDiagram/portLabels.ts
apps/playground/src/widgets/FlowDiagram/style.ts
apps/playground/src/widgets/FlowDiagram/types.ts

<!-- done: 5 findings, files read: 9 -->
