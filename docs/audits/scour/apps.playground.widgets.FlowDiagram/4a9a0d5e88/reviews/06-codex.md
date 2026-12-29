## Crowded story drops announced marks that its copied voices wait for
- where: apps/playground/src/widgets/FlowDiagram/crowded.ts:19 (crowdedComposition)
- scenario: Open Crowded with the built-in marks and hits preset included. Its “on beat” voice is copied with a start anchor on “beat”, but its preset's announced mark is discarded because the returned composition inherits only the first preset's announcements. The copied voice cannot resolve the wait it resolves in the original preset.
- evidence: read
- severity: medium
- size: design
- cause: partial composition merge
- confidence: sure

## Bounded outlines pin ends that the clamp moves
- where: apps/playground/src/widgets/FlowDiagram/foldOutlines.ts:69 (endsOf)
- scenario: An ordinary bounded opacity multiply channel selects blits:mul:bounded. The example multiply has f(0) = 0, but the bounded example clamps that output to 0.2. The drawing still pins the lower edge at its input height because it tests the unclamped function, so the edge depicts a fixed endpoint even though the output moved. Bounded max and min have the same problem at the upper and lower edges respectively.
- evidence: read
- severity: low
- size: function
- cause: fixed endpoints checked before clamping
- confidence: sure

## Controls carries a picked node into presets that do not contain it
- where: apps/playground/src/widgets/FlowDiagram/FlowDiagram.stories.tsx:44 (Controlled)
- scenario: Pick the warm voice in the default crossfade preset, then switch the preset control to stagger wave. The story retains and displays `voice:warm` and passes it back as the controlled selection even though the new diagram has only the wave voice. The selection should clear when the selected ID leaves the diagram.
- evidence: read
- severity: low
- size: function
- cause: selection retained across graph replacement
- confidence: likely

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

<!-- done: 3 findings, files read: 9 -->
