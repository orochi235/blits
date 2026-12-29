## The crowded story breaks presets' named anchors when it prefixes their IDs
- where: apps/playground/src/widgets/FlowDiagram/crowded.ts:19 (crowdedComposition)
- scenario: Open Crowded. The anchors preset's pair span keeps its `{ after: 'both' }` start reference, while the target is renamed to `anchors/both`. The composition sent to `flowOf` has an unresolved anchor where the original preset has a valid one. Its `{ with: 'beat' }` reference also loses its target because the crowded composition omits the preset's announced mark.
- evidence: read
- severity: medium
- fix: none beyond the cited file
- size: function
- cause: ID remapping omits placement references
- confidence: sure

## Bounded fold outlines pin an edge the bounds change
- where: apps/playground/src/widgets/FlowDiagram/foldOutlines.ts:69 (endsOf)
- scenario: Render the default opacity channel, which uses bounded multiplication. The outline's example clamps the output low end from 0 to 0.2, but the bottom of the outline stays level because the pinning check compares the raw product at zero. The bottom edge should move with the clipped minimum, just as the top edge moves with the clipped maximum. Bounded min and max have the same problem at their raw fixed endpoints.
- evidence: read
- severity: low
- fix: none beyond the cited file
- size: line
- cause: pinning ignores clipped output endpoints
- confidence: sure

## Controls reports a picked node after it disappears from the diagram
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:43 (Controlled)
- scenario: In Controls, select the warm voice in crossfade, then switch the preset to stagger wave. The displayed graph has no `voice:warm`, but the readout still says `picked: voice:warm` and that ID stays selected in the props. The readout should show no selection once the selected item is absent.
- evidence: read
- severity: low
- fix: none beyond the cited file
- size: function
- cause: selection state is reused across graphs without checking membership
- confidence: sure

## Removing one explicit pin resets the layout of other held nodes
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx:128 (DrawnFlowDiagram)
- scenario: Use `hold` with two explicit pins, then remove one pin while keeping the other and add an upstream node. The release clears the entire previous-position map, so existing unpinned nodes are ranked and placed again. Hold promises to keep those surviving nodes in place while laying out the new node.
- evidence: read
- severity: low
- fix: none beyond the cited file
- size: function
- cause: partial pin release invalidates the whole held layout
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
<!-- done: 4 findings, files read: 9 -->
