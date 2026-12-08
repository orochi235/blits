## A wave in a blend prevents other voices from getting their solos
- where: apps/playground/src/blits/cueBlend.ts:43 (silent)
- scenario: Blend a wave with nonempty depth and a keys voice under the same role, then view the keys voice's solo. The full blend cues, but the solo's wave copy still advertises its original wave plan while declaring no writes. Blits rejects the whole solo blend, so the keys voice is missing from its own preview.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: silent copies retain wave metadata with incompatible writes
- confidence: sure

## A nested span's parent-facing hint overrides its own budget priority
- where: apps/playground/src/blits/cueGroups.ts:191 (ready)
- scenario: Set an inner span's budget priority to strong, then set its fit hint within the outer span to weak. If the inner span has children that exceed its budget after fitting, its own budget now behaves as weak and lets them run long, even though the edit was to how the inner span competes within its parent.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/engine/time/spans.ts
- size: design
- cause: child priority and span budget priority share one spec field
- confidence: sure

## Anchors that select a blend member by its written channel stop resolving in solos
- where: apps/playground/src/blits/cueBlend.ts:44 (silent)
- scenario: Blend a keys voice that writes glow with another that writes scale. Set a separate voice's start anchor to follow the end of the voice that writes glow. The full mix finds the glow writer, but the separate voice's solo has a glow member declaring no writes, so the anchor never finds it and the separate voice stays pending.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: silencing a member removes metadata used for placement queries
- confidence: sure

## A failed pull can leave the destination with parts of two frames
- where: apps/playground/src/blits/playerColumns.ts:47 (tryPull)
- scenario: Call Player.solo with output columns sized to their active channel widths, including four color values per subject under the default replace rule. Pull succeeds into the maximum-width scratch columns. Copying offset, turn, and scale succeeds, then copying the entire scratch color array throws because the output color column is smaller. The caller is left with new offsets, turns, and scales alongside old color, opacity, and glow.
- evidence: read
- severity: low
- fix:
- size: function
- cause: incremental publication copies scratch capacity instead of validating and copying active values
- confidence: sure

## Files read

apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/kit.ts
apps/playground/src/blits/playerColumns.ts
apps/playground/src/blits/readBack.ts

<!-- done: 4 findings, files read: 6 -->
