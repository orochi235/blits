## A new patch copy can inherit an older copy's cached wave plan
- where: src/values/motion/easing/wave.ts:92 (planOf)
- scenario: Take a square wave and a caller-owned options object `{ shape: 'square' as const, depth: { x: 2 } }`. Cue a spread copy with that object as `wave`, change the caller-owned depth to 5, then cue a second spread copy with the same object. The second copy plays at depth 2. The documented snapshot is taken when each copy is first cued or called, so the first copy should keep 2 and the second should take 5.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/wave.ts
- size: design
- cause: snapshots keyed by options identity across patches
- confidence: sure

## Constructing a wave drops inherited option values that a patch copy honors
- where: src/values/motion/easing/wave.ts:140 (wave)
- scenario: Supply a class instance with an own `depth = { x: 2 }` and a stable `get shape(): WaveShape { return 'square'; }`. At the start, the constructed patch yields 0 because the options spread drops the getter and the plan defaults to sine. A spread copy carrying the same instance as its replacement `wave` yields 2. Both should use the supplied square shape. Prototype getters for cycles and phase are lost on the constructor path too.
- evidence: read
- severity: low
- fix: src/values/motion/easing/wave.ts
- size: function
- cause: option capture uses an own-enumerable spread
- confidence: sure

## A copied wave can take its rest from an inherited kit channel
- where: src/values/motion/easing/wave.ts:107 (planOf)
- scenario: Define a class whose getter `x` returns a shared `mul()` channel. Cue a spread copy of a kitless square x wave with this instance as `wave.kit` on a mix with an own x channel holding that same `mul()`. The copy passes compatibility and swings around 1. Giving the same options to `wave()` refuses the inherited channel via `keptKit`. The copy should apply the same own-channel rule before taking the rest.
- evidence: read
- severity: low
- fix: src/values/motion/easing/wave.ts
- size: function
- cause: plan construction bypasses kit name validation
- confidence: sure

## A detached sampler silently plays the original wave after a copy changes the depth
- where: src/values/motion/easing/wave.ts:150 (at)
- scenario: Make a square wave with x depth 2, then spread-copy it with x depth 5. A preview helper that takes the declared `Patch['at']` callback can accept `copy.at` and call it at phase 0 without a receiver. It gets 2, while `copy.at(...)` gets 5. Sampling the copied patch should use its depth, or the declaration should require a receiver so the detached call is rejected.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: design
- cause: receiver-dependent sampling exposed with a receiver-free signature
- confidence: sure

## Files read

src/values/motion/easing/wave.ts

<!-- done: 4 findings, files read: 1 -->
