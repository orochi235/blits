## The Crowded story drops ownership edges for grouped preset voices
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:108 (Crowded.render)
- scenario: Open Crowded and look for the owner fade preset's band and its children. The story copies the children with prefixed voice IDs but preserves their owner IDs and takes groups only from the first preset, stagger wave. The band never appears and its ownership edges are discarded by the scene builder.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: merged voices without their groups and ownership references
- confidence: sure

## The Crowded story omits the blend preset's shared weight path
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:108 (Crowded.render)
- scenario: Compare the blend preset in Controls with its voices in Crowded. The copied voices still have their roles, but the composition uses the first preset's blend definitions. flowOf cannot find the shared blend expression and leaves out the blend step and its signal edges.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: merged voices without their role definitions
- confidence: sure

## Clearing dragged positions while hold is on leaves the nodes pinned
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:93 (FlowDiagram)
- scenario: In the Both panel, enable edit, drag a node, then press “lay out” while edit stays enabled. The panel clears positions, but the widget falls back to the just-recorded dragged coordinates in stood and pins the node again. The button disappears while the layout remains where it was.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/BothPanel.tsx
- size: function
- cause: clearing explicit positions falls back to held positions
- confidence: sure

## Changing a visible port's tone can leave its dot in the old color
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:126 (FlowDiagram)
- scenario: Keep flow and geometry stable, keep onConnect enabled, and change a visible port from flow to timing. DiagramView retains the port layer and its cached region for that scene generation. The region already captured the blue fill, so a redraw still paints blue where the current tone requires amber.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: stable port options retain a cached fill across tone changes
- confidence: sure

## Collapse state accumulates IDs of removed nodes
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:76 (FlowDiagram)
- scenario: In a long-lived editable diagram, repeatedly collapse a node and remove it, then add another node with a fresh ID. Every removed ID stays in collapsed until unmount. If a later node reuses a removed ID, it also starts collapsed.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: collapse state is never reconciled with live node IDs
- confidence: sure

## An abandoned render can supply positions to the next held layout
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:118 (FlowDiagram)
- scenario: Commit graph A, start a transition to graph B that lays out a shared node elsewhere with hold off, and let a sibling suspend before B commits. Replace that transition with graph C with hold on. The memo for B already wrote stood, so C pins the shared node at B's unseen position instead of where A last displayed it.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: position snapshot is written during render before commit
- confidence: sure

## Timing styling drops an explicitly named destination port
- where: apps/playground/src/widgets/FlowDiagram/edges.ts:30 (edgesOf)
- scenario: Supply a timing edge with port set to a destination input named amount. The edge is colored amber but DiagramView gets no toPort, so layout or routing chooses the endpoint instead of honoring amount. The same explicit port works if timing is unset.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: timing branch suppresses authored ports along with defaults
- confidence: sure

## The edge prefix still lets a distinct node and edge collide
- where: apps/playground/src/widgets/FlowDiagram/edges.ts:19 (idOf)
- scenario: Pass a node with ID edge:main and an otherwise valid edge with ID main between two other nodes. The public flow shape permits these distinct IDs, but the edge is renamed edge:main, so diagramScene throws when it finds two scene items with that ID.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: function
- cause: generated edge IDs share the unrestricted node ID namespace
- confidence: sure

## An abandoned render can change which connections the visible diagram accepts
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:125 (FlowDiagram)
- scenario: Render an editable diagram, then start a transition that changes canConnect to reject a previously allowed pair and suspends in a sibling. While the original editor is still visible, try that pair. Its installed predicate reads the uncommitted replacement and refuses the drag.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: event predicates are published during render
- confidence: sure

## Collapsing a step sends its parameter edge to an unrelated port
- where: apps/playground/src/widgets/FlowDiagram/style.ts:74 (rowsOf)
- scenario: In StaggerWave, click the stagger step header. The delay input exists only in a detail row, so the collapsed body loses the port while its incoming parameter edge still names delay. The router falls back to a facing perimeter port and stops showing which input that signal feeds.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: function
- cause: edge endpoints rely on rows discarded by collapse
- confidence: sure

## A named input can resolve to a compass port instead of its own row
- where: apps/playground/src/widgets/FlowDiagram/style.ts:75 (rowsOf)
- scenario: Give a step inputs ['n'] and connect an edge to its named input n. The body has both a north compass port and the left-side row port with ID n. Port lookup takes the compass port first, so the edge ends at the top instead of the labeled row.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/edges.ts
- size: function
- cause: named inputs share IDs with compass ports
- confidence: sure

## Hot reload accumulates unreleased font and outline registrations
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:19 (module initialization)
- scenario: Edit and hot-reload the FlowDiagram module repeatedly while developing stories. Each evaluation takes two new font holds and pushes another card outline definition. The returned disposers are discarded and the imported registries retain the previous registrations for the life of the page.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: module-level registrations discard their release functions
- confidence: sure

## The flow stories construct unnamed mixes that the debug panel cannot list
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:85 (Picking)
- scenario: Open Crossfade with the debug panel. Its flowOf call compiles a mix through outlineOf without a name and passes listed: false, so there is no listed mix for the story. Controls' flow and both views and the other stories that call flowOf use the same path. CLAUDE.md requires every demo mix to have a name and appear in the panel.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/flow.ts, apps/playground/src/blits/outline.ts
- size: design
- cause: stories use an unnamed compilation path that opts out of the panel
- confidence: sure

## Files read

apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx
apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
apps/playground/src/widgets/FlowDiagram/edges.ts
apps/playground/src/widgets/FlowDiagram/index.ts
apps/playground/src/widgets/FlowDiagram/style.ts
apps/playground/src/widgets/FlowDiagram/types.ts

<!-- done: 13 findings, files read: 6 -->
