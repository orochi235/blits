## Controls keeps a selection from the previous preset
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:44 (Controlled)
- scenario: Select the warm voice in crossfade, then choose stagger wave. The new graph has no warm voice, but the story still reports the crossfade ID as picked and passes it as its selection. A preset switch should clear the old pick, even if another preset happens to reuse its ID.
- evidence: read
- severity: low
- size: function
- cause: selection state survives a preset switch
- confidence: sure

## The crowded story drops marks that some of its copied voices wait for
- where: apps/playground/src/widgets/FlowDiagram/crowded.ts:19 (crowdedComposition)
- scenario: The Crowded story copies the marks-and-hits preset's on-beat voice with its start anchored to beat, but keeps the opening stagger-wave preset's composition fields and never copies the announced beat. The standalone marks-and-hits voice can resolve the host mark. The crowded copy waits on a mark its composition never announces. The anchors preset also announces a beat at a different time, so concatenating the marks without preserving their scope would change which one answers.
- evidence: read
- severity: low
- size: design
- cause: copies dependent voices without their host marks
- confidence: sure

## Bounded max and min outlines keep an endpoint pinned after clipping it
- where: apps/playground/src/widgets/FlowDiagram/foldOutlines.ts:67 (endsOf)
- scenario: Enable bounds for a max channel such as glow. The bounded illustration cuts the typical high output from 1 to 0.86, but the fixed-end test still compares the unclamped f(1) to 1. This pins the right top to the left top and depicts the high endpoint as unchanged. Bounded min does the same at the low endpoint. The outline should decide which endpoints stay fixed from the mapping it actually draws.
- evidence: read
- severity: low
- size: line
- cause: endpoint checks use the unclamped fold
- confidence: sure

## Duplicate names keep valid voices and a whole blend out of the crowded mix
- where: apps/playground/src/widgets/FlowDiagram/crowded.ts:9 (ownedIn)
- scenario: Open Crowded. Crossfade's warm and cool cue first. The blend preset's warm and cool have distinct prefixed IDs but still have the same names, so cueAll rejects them and skips their entire blend, including green. Owner fade's warm is also refused. The diagram is built partly from fallback data for those voices instead of the mix that the story is meant to depict.
- evidence: read
- severity: medium
- size: design
- cause: namespaces IDs but leaves engine cue names shared
- confidence: sure

## A bounded outline depicts clipping even where that channel's bounds pass the illustrated values through
- where: apps/playground/src/widgets/FlowDiagram/foldOutlines.ts:145 (foldOutlineFor)
- scenario: View a flow with the default opacity rule, mul with bounds [0, 1]. Its outline's own example maps [0, 2] to [0, 1] by multiplying by 0.5, so these bounds clip none of that example's values. The bounded outline instead clips its example to [0.2, 0.8] and gathers interior lines at both ends. Widening the bounds in the Rules panel leaves the same invented clipping in the outline while the stamp draws the actual configured bounds.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FlowDiagram/FlowDiagram.tsx
- size: design
- cause: substitutes a fixed symmetric cut for the channel's bounds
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
