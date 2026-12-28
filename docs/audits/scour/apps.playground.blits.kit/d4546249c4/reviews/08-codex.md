## Selecting mean for offset makes rest poses fail to copy
- where: apps/playground/src/blits/playerColumns.ts:30 (copied)
- scenario: In Rules, set offset to mean and pick a subject before any offset voice contributes, or after its last offset voice finishes. The engine's vector mean has no rest and the pose omits offset. Spreading that missing field throws, so the picked subject's sample and historical read fail even though the engine returned a valid pose. The copy should preserve the absent channel, as it does for color.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/kit.ts, apps/playground/src/blits/desk.ts, apps/playground/src/app/Inspector.tsx
- size: function
- cause: unconditional copy of a rest-less channel
- confidence: sure

## Rules accept bounds that the kit silently discards
- where: apps/playground/src/blits/kit.ts:158 (numberChannel)
- scenario: A typed composition can set opacity to { rule: 'mean', bounds: [0, 1] }. The kit builds an unbounded mean and can fold an authored opacity of 2 to 2. The Rules panel only offers bounds on bounded rules. The type should reject bounds on mean, last, and angle, whose constructors here ignore them.
- evidence: read
- severity: low
- size: design
- cause: shared option type allows bounds for unbounded variants
- confidence: sure

## Nonrotation channels accept the rotation-only angle rule
- where: apps/playground/src/blits/kit.ts:137 (Rules)
- scenario: A typed composition can set scale to { rule: 'angle' }, and kitOf gives scale wrapped angle arithmetic. rulesFor excludes angle from scale, opacity, and glow because turn is the only rotation. Those channel types should enforce the same restriction.
- evidence: read
- severity: low
- size: design
- cause: nonrotation channels use the unrestricted rule type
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
