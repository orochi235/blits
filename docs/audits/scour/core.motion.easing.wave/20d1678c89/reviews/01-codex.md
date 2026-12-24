## A numbered channel is declared as a string in the patch's writes
- where: src/values/motion/easing/wave.ts:136 (wave)
- scenario: Build the numbered-channel wave from the wave tests with output type `{ 0: number }` and depth `{ 0: 1 }`. A caller can assign `p.writes[0]!` to a variable of type `0` and use it to look up channel 0 in a `Map<0, string>`. The lookup misses because the actual value is `'0'`. The public writes type should represent the channel names the constructor returns.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: design
- cause: enumerable string keys cast to keyof O
- confidence: sure

## A wave can write values outside a channel's numeric literal type
- where: src/values/motion/easing/wave.ts:27 (WaveOptions)
- scenario: `wave<null, { enabled: 0 | 1 }>(100, { shape: 'square', depth: { enabled: 1 } })` typechecks. A standalone read at phase 0.75 returns `{ enabled: -1 }` even though its declared result only allows 0 or 1 for that field. Depth should only be accepted where the channel can hold arbitrary numeric wave samples.
- evidence: read
- severity: low
- fix:
- size: line
- cause: depth admits numeric literal subtypes
- confidence: sure

## A copied wave can play against a different kit from the one cue checks
- where: src/values/motion/easing/wave.ts:89 (planOf)
- scenario: Create a square wave for an additive x channel, then use the documented spread-copy pattern to change `wave.kit` to a kit with a multiplicative x channel, keeping the same depth and writes. The wave now emits 1.25 at depth 0.25 in its first half, while cue still checks the old additive `patch.kit` and admits it to the additive mix. Cue should check the kit that supplies the copied wave's rest, or reject the conflicting metadata.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: independent kit metadata for sampling and cue validation
- confidence: sure

## A copied wave bypasses validation of its starting phase
- where: src/values/motion/easing/wave.ts:71 (planOf)
- scenario: Copy a square wave using the documented `{ ...p, wave: { ...p.wave, depth: { x: 1 }, phase: 1.25 } }` pattern after a user enters 1.25 in a phase field. The same phase is refused by `wave()`, but the copy cues and silently plays as if the starting phase were 0.25. The documented 0–1 range should be enforced when a copy first takes its plan too.
- evidence: read
- severity: low
- fix:
- size: function
- cause: option validation only runs through the constructor
- confidence: sure

## A wave for an output with no numeric channels accepts nonnumeric depths
- where: src/values/motion/easing/wave.ts:26 (WaveOptions)
- scenario: `wave<null, { label: string }>(100, { depth: { label: 1 } })` typechecks because filtering out the only key leaves an empty object type. The patch nevertheless writes a number to label at runtime and declares the delta as having an optional string label. A depth for label should be rejected by the type.
- evidence: read
- severity: low
- fix:
- size: design
- cause: an empty mapped type accepts arbitrary object properties
- confidence: sure

## Files read

src/values/motion/easing/wave.ts

<!-- done: 5 findings, files read: 1 -->
