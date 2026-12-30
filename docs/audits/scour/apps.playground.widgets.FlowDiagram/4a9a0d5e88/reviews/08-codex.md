## Controls keeps reporting a selection after the selected node disappears
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:44 (Controlled)
- scenario: In Controls, pick the POSE node in the flow view, then switch to timing. The timing graph has no pose node, but the story still reports `picked: pose` and supplies that id as the selection. The story should clear a pick that is absent from the new graph.
- evidence: read
- severity: low
- size: function
- cause: selection state survives graph replacement
- confidence: sure

## Releasing one explicit pin discards all layout history under hold
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:128 (DrawnFlowDiagram)
- scenario: In a held editable graph with two dragged nodes, replace `positions` with a map that removes just one dragged id while retaining the other. The single removal makes `previous` undefined for every node, so all implicitly held nodes go back into the layout along with the released node. Unrelated nodes should keep their positions while hold remains enabled.
- evidence: read
- severity: low
- size: function
- cause: any pin removal invalidates the whole prior layout
- confidence: sure

## Bounded fold outlines pin a side that the clipping moves
- where: apps/playground/src/widgets/FlowDiagram/foldOutlines.ts:69 (endsOf)
- scenario: Open the Both story, whose anchors preset includes an opacity channel with the default bounded multiply rule. Its representative sweep is `a * 0.5` over [0, 2], and the bounded template clips its output to [0.2, 0.8]. The outline pins its lower edge as if the input minimum 0 still mapped to itself, although the clipping raises it to 0.2. Pinning should use the clipped mapping so the bounded outline shows the lower side moving too.
- evidence: read
- severity: low
- size: line
- cause: endpoint checks use the unclipped function
- confidence: sure

## Crowded layout sends duplicate voice names to the mix compiler
- where: apps/playground/src/widgets/FlowDiagram/crowded.ts:6 (ownedIn)
- scenario: Open Crowded. Crossfade, Blend, and Owner Fade all supply a voice named `warm`, and Crossfade and Blend also supply one named `cool`. Their prefixed IDs differ, but `flowOf` compiles the synthetic composition through `outlineOf`, and `cueAll` rejects later voices by name. The Blend members are cued together, so a duplicate rejects the whole blend, including `green`. The graph's authored-data fallback can still draw their cards, but it has no compiled outline entries for those voices. The synthetic composition should keep each preset's voices compilable together.
- evidence: read
- severity: medium
- size: function
- cause: preset namespaces cover ids but omit voice and group names
- confidence: sure

## Connection callbacks can receive named input IDs outside the documented compass names
- where: apps/playground/src/widgets/FlowDiagram/types.ts:71 (FlowEnd)
- scenario: Render the crossfade signal flow with `onConnect` and the default port options. Its weight steps have an `input:amount` port. The default visibility and connection predicate admit that port, and the wrapper passes its id straight to `onConnect`. The callback's documented four compass names omit this normal endpoint, so a caller following the contract cannot interpret the connection correctly.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: line
- cause: compass-only API documentation predates named inputs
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
