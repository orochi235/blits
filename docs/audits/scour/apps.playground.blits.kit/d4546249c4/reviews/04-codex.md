## Typed compositions can specify fold rules the playground rejects on import
- where: apps/playground/src/blits/kit.ts:86 (NumberRuleSpec)
- scenario: A preset typed as Composition can set rules.opacity to { rule: 'last', bounds: [0, 1] }. kitOf plays it with no bounds, but the same preset serialized as JSON is rejected by load.ts. Likewise, { rule: 'angle' } typechecks for scale and is played as a wrapped angle, while the picker and JSON loader allow angle only for turn. The authored types should encode the restrictions that rulesFor and the loader enforce.
- evidence: read
- severity: low
- fix: apps/playground/src/app/RulesPanel.tsx
- size: design
- cause: fold spec types allow unsupported rule and bounds combinations
- confidence: sure

## Stepping the playground mix in the debug panel makes trace-ahead plot ramps across held values
- where: apps/playground/src/blits/readBack.ts:35 (traceAhead)
- scenario: Play a linear turn voice, set the mix's grid to 100 ms in the debug panel, and inspect the next 1000 ms. The pose holds until each grid boundary and jumps there. Supplying a 5 ms trace grid disables the engine's exact step trace, so the plot connects the last sample of one hold to the next value with a sloped segment instead of showing the jump at the boundary.
- evidence: read
- severity: low
- fix: apps/playground/test/readBack.test.ts
- size: function
- cause: explicit sampling grid bypasses the mix's step trace
- confidence: sure

## A mean offset with no active writer breaks subject sampling and read-back
- where: apps/playground/src/blits/playerColumns.ts:28 (copied)
- scenario: Set offset to mean in the Fold Rules panel, pick a subject, and play a score that only writes scale. vec(2, mean()) has no rest, so probe omits offset. copied unconditionally spreads p.offset and throws. The inspector loses the entire sample, including scale and the voice weights, and readBack reports an error for the same valid pose. Default replacement color and the rest-less scalar rules can also omit fields that Mixed declares required. The copy and its consumers should preserve absent channels and continue to show the channels they can read.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/kit.ts, apps/playground/src/blits/desk.ts, apps/playground/src/app/Inspector.tsx
- size: design
- cause: required pose fields assume channels with no rest always contribute
- confidence: sure

## Files read

apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/kit.ts
apps/playground/src/blits/playerColumns.ts
apps/playground/src/blits/readBack.ts
apps/playground/src/blits/writes.ts

<!-- done: 3 findings, files read: 7 -->
