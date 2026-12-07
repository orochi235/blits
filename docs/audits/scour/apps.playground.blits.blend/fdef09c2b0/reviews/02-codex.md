## Sharing a blend mark can make a composition impossible to reload
- where: apps/playground/src/blits/blend.ts:61 (follow)
- scenario: Enable a blend on a 1000 ms voice with a mark at 800 ms and a 500 ms voice of the same role. The second voice inherits the mark while keeping its shorter patch. The saved composition now fails the loader's per-patch mark range check. Editing a shared mark on the longer voice can produce the same result.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/load.ts, apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: shared marks copied without checking member patch lengths
- confidence: sure

## A nested span's child hint replaces its own budget priority
- where: apps/playground/src/blits/cueGroups.ts:163 (ready)
- scenario: Configure a nested span with a weak budget priority and a required priority as a child of its parent. The required child hint overwrites the value given to the nested span's fitter. Its own children are then fitted against a required budget even though its settings say weak.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/engine/time/spans.ts
- size: design
- cause: the child claim and span budget share one priority field
- confidence: sure

## Extra span hints override authored cue options
- where: apps/playground/src/blits/cueGroups.ts:163 (ready)
- scenario: Import a span child with rate 1 and hints containing faster 2 and rate 3. The loader accepts the extra hint key and cueing runs the child from rate 3. Only the documented fit hints should affect its cue.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unchecked hint keys merged into cue specs
- confidence: sure

## Blending a keys voice can copy its current-value option onto an incompatible patch
- where: apps/playground/src/blits/blend.ts:61 (follow)
- scenario: Give a keys voice `from: 'current'` and blend its role with a function-patch voice. Enabling the blend from that first voice copies the setting to the function patch. The engine rejects the complete blend because only keys patches take this setting. Both voices could play before the edit.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/VoiceColumn.tsx
- size: function
- cause: blend edits apply patch-specific options without checking every member
- confidence: sure

## Wiring an announced mark can silently anchor to a voice instead
- where: apps/playground/src/blits/wire.ts:80 (placed)
- scenario: Announce unscored `beat` at 100 ms and cue a top-level voice named `beat` at 500 ms. Drag the announced mark onto another top-level voice's start. The wire succeeds with `{ with: 'beat' }`, which resolves to the later-cued voice at 500 ms. The wire should preserve the selected source or be refused when the query cannot distinguish it.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: mark queries skip the ambiguity check
- confidence: sure

## A host mark sharing the destination's name cannot be wired
- where: apps/playground/src/blits/wire.ts:76 (placed)
- scenario: Announce an unscored `beat` and drag it to the start of a top-level voice also named `beat`. The drag is refused even though the resolver excludes the destination voice and accepts the host announcement as its source.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: name equality used as a self-dependency check for host marks
- confidence: sure

## A wire is refused when only one branch of an existing any anchor would loop
- where: apps/playground/src/blits/wire.ts:87 (placed)
- scenario: Let A start on `any` of B's end or C's start, with C starting independently. Drag A's end to B's start. The wire checker follows the B branch back to itself and refuses the drag. Blits allows this placement because C can place A independently and A can then place B.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/anchor.ts
- size: function
- cause: cycle checker treats any as all
- confidence: sure

## A long imported fit list throws before cueing can report an error
- where: apps/playground/src/blits/fit.ts:23 (fitOf)
- scenario: Import a span with one million stock fit steps. The loader accepts a fit array of that length, then spreading the compiled list into `pipe` exceeds the JavaScript engine's call argument limit. The throw escapes group spec construction and prevents cueing the whole composition.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded array spread into a function call
- confidence: sure

## A voice ID can overwrite a span fit step's fault counter
- where: apps/playground/src/blits/cueGroups.ts:173 (keep)
- scenario: Import a span with ID `s` whose first fit step throws, and a child voice with ID `s span.fit.0` whose expressions work. The loader accepts both distinct IDs. Cueing the child after the span replaces its step counter with the child's fault total, so the fit editor conceals the recurring error.
- evidence: read
- severity: low
- fix: apps/playground/src/app/FitSteps.tsx, apps/playground/src/app/GroupPanel.tsx, apps/playground/src/app/VoiceColumn.tsx
- size: design
- cause: raw item IDs and composite fit step keys share a map
- confidence: sure

## Files read
apps/playground/src/blits/blend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/same.ts
apps/playground/src/blits/wire.ts
<!-- done: 9 findings, files read: 5 -->
