## A silent mean offset makes picked-subject reads fail
- where: apps/playground/src/blits/playerColumns.ts:28 (copied)
- scenario: Set the Offset rule to mean in the Rules panel and pick a subject while no voice writes offset. The engine omits that channel because mean has no rest. Spreading the missing offset throws, so the picked-subject sample fails and the Read Back panel reports an error for an otherwise readable pose. The copy should preserve the omitted offset, as it does for an omitted replacement color.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/kit.ts
- size: function
- cause: unconditional copy of an optional pose field
- confidence: sure

## Trace Ahead can miss an entire visible frame on the debug panel's grid
- where: apps/playground/src/blits/readBack.ts:35 (traceAhead)
- scenario: Set the playground mix to the debug panel's 30 Hz grid and trace 10,000 ms from the grid origin. A one-pass turn cue starting 130 ms after the origin and lasting 25 ms shows in the cell from about 133.3 to 166.7 ms. The helper forces a separate 41.67 ms trace grid, so it reads the surrounding cells and the cue disappears from the plot. An ordinary trace can read the mix grid's actual transitions in this window.
- evidence: read
- severity: medium
- fix: apps/playground/test/readBack.test.ts
- size: function
- cause: explicit trace grid bypasses mix-grid step detection
- confidence: sure

## Numeric rule types accept bounds the compiler discards and the loader rejects
- where: apps/playground/src/blits/kit.ts:85 (NumberRuleSpec)
- scenario: Author a typed composition with an opacity rule of mean and bounds of [0, 1], using the documented rules field. The composition type accepts it and numberChannel silently drops the bounds. Save and reopen that composition and load rejects the same rule. The spec should prohibit bounds on mean, last, and angle at the type level.
- evidence: read
- severity: low
- fix: apps/playground/src/app/RulesPanel.tsx, apps/playground/src/widgets/FoldStamp/stamp.ts
- size: design
- cause: bounds are independent of the rule discriminator
- confidence: sure

## Scalar channel types allow an angle rule the editor and loader restrict to turn
- where: apps/playground/src/blits/kit.ts:137 (Rules)
- scenario: A typed preset with a scale rule of angle compiles to a wrapping angle channel and can be shared, but its link fails to reopen because rulesFor excludes angle from scale. The type should enforce the same channel restriction for scale, opacity, and glow that the editor and loader enforce.
- evidence: read
- severity: low
- fix: apps/playground/src/app/RulesPanel.tsx
- size: design
- cause: scalar fields share a rule type that includes angle
- confidence: sure

## Files read

apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/kit.ts
apps/playground/src/blits/playerColumns.ts
apps/playground/src/blits/readBack.ts
apps/playground/src/blits/writes.ts

<!-- done: 4 findings, files read: 7 -->
