## Crowded drops owner-to-child edges from its preset diagrams
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:104 (Crowded.render)
- scenario: Open Crowded with the owner fade preset among the inputs → the three children still refer to owner `band`, but the synthetic composition inherits only the first preset's groups, so their owner node and links are absent.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only voices are copied and namespaced
- confidence: sure

## Vertical named input rows and horizontal parameter routing disagree about the input side
- where: apps/playground/src/widgets/FlowDiagram/edges.ts:15 (portsOf)
- scenario: Switch a flow with named parameter inputs to Right or Left → an explicit input still overrides the perpendicular north port and lands on the left side, on the flow axis. On Left it comes into the same side the target's output leaves from.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/style.ts, apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: function
- cause: named input rows are always on the left
- confidence: sure

## The default connection rule accepts a drag back to its starting port
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:137 (FlowDiagram)
- scenario: Supply `onConnect` without `canConnect`, then drag from a node's north port and release back on that same port → target resolution creates a separate port object for the same endpoint, so `a !== b` passes and the callback receives a self-connection.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: object identity used for endpoint identity
- confidence: sure

## Port tone and hiding are dropped when a diagram is read-only
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:157 (FlowDiagram)
- scenario: Pass `portTone` to color or hide ports without enabling editing → the widget forwards the styling only with `onConnect`, and DiagramView defaults to showing no port affordances. There is no way to use the documented tones in a read-only diagram.
- evidence: read
- severity: low
- fix:
- size: function
- cause: port display coupled to the connection callback
- confidence: sure

## Port labels never reach ports on group boxes
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:94 (FlowDiagram)
- scenario: In the combined view, enable editing and port labels on owner fade → the `band` box can offer group ports, but the widget evaluates `portLabel` only for entries in `flow.nodes`. The group's ports have no labels even though their jobs match the ports of a standalone group node.
- evidence: read
- severity: low
- fix:
- size: function
- cause: port label setup only handles standalone nodes
- confidence: likely

## Collapsed IDs accumulate after their nodes disappear
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:76 (FlowDiagram)
- scenario: Keep the widget mounted while adding and deleting nodes, closing each new node's header before deleting it → every deleted ID stays in the set, and each subsequent click copies the whole set. If a later node reuses an ID, it starts collapsed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: collapse state never reconciled with the current graph
- confidence: sure

## Hold makes the direction control leave existing nodes in the previous layout
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:93 (FlowDiagram)
- scenario: In Controls, enable Hold, then change Down to Right without changing the preset or view → all existing nodes are pinned to their vertical positions while the diagram switches edges to horizontal ports. Hold is described as keeping nodes in place across preset or view changes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: held positions reused across layout directions
- confidence: sure

## Crowded removes blend weights from the blend preset's voices
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:109 (Crowded.render)
- scenario: Compare the blend preset with Crowded → the copied voices retain their `tone` role, but the synthetic composition inherits the first preset's blend table, so `flowOf` draws no blend weighting steps for them.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: blend definitions omitted from synthetic composition
- confidence: sure

## The flow stories compile unnamed mixes
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:24 (VIEWS.flow)
- scenario: Open the Controls story on its default Flow view → `flowOf` compiles a mix through `outlineOf` with no name and closes it for inspection. The story creates an unnamed mix despite CLAUDE.md requiring a name for every demo mix. The other stories that call `flowOf` use the same path.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/flow.ts, apps/playground/src/blits/outline.ts
- size: function
- cause: the inspection compile receives no mix name
- confidence: sure

## An existing port can keep its old color after portTone changes
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:126 (FlowDiagram)
- scenario: Keep the same editable graph and change a visible port's tone from flow to timing → the callback ref changes but the port layer and graph generation stay the same. The existing affordance region has already captured its fill, so it continues drawing blue instead of amber until the region is rebuilt.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stable port options retain cached paint across tone changes
- confidence: sure

## Collapsing a step retargets its named parameter edge
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:100 (FlowDiagram)
- scenario: Collapse a weight step that receives an edge on its named `amount` input → the port row disappears while the scene edge still names `amount`. The router falls back to a facing compass port, which can be the same one used by the main input and make the two inputs appear to enter together.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/edges.ts, apps/playground/src/widgets/FlowDiagram/style.ts
- size: function
- cause: collapsed nodes remove named ports without remapping dependent edges
- confidence: sure

## Edge scene IDs can still collide with node IDs
- where: apps/playground/src/widgets/FlowDiagram/edges.ts:19 (idOf)
- scenario: Give the widget nodes named `source` and `edge:x`, with edge ID `x` from the first to the second → the edge's generated scene ID equals the second node's ID and diagramScene throws. The public node ID type does not reserve the `edge:` prefix.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: function
- cause: edge ID prefix is also valid in the node namespace
- confidence: sure

## Files read

apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx
apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
apps/playground/src/widgets/FlowDiagram/edges.ts
apps/playground/src/widgets/FlowDiagram/index.ts
apps/playground/src/widgets/FlowDiagram/style.ts
apps/playground/src/widgets/FlowDiagram/types.ts

<!-- done: 12 findings, files read: 6 -->
