## Scalar roles ignore a channel's custom interpolation on lanes
- where: src/engine/lanes/pull/gather.ts:124 (gatherScalar), src/engine/lanes/pull/gather.ts:173 (gatherInto)
- scenario: Give a stock sum channel the quadratic scalar lerp pattern used in test/gpu-keys-pack.test.ts. Cue two overlapping scalar patches with values 0 and 8 and weights 0.5 in one role. Once the members are filling on lanes, the role adds 4 to the rest. The same role on the general path calls the channel's lerp at 0.5 and adds 2. Function patches hit gatherScalar and keys hit gatherInto.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/gather.ts
- size: function
- cause: scalar role interpolation bypasses channel.lerp
- confidence: sure

## Files read

src/engine/lanes/pull/columns.ts
src/engine/lanes/pull/gather.ts
src/engine/lanes/pull/layout.ts

<!-- done: 1 findings, files read: 3 -->
