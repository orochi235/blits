## The wave constructor drops playback settings supplied by class getters
- where: src/values/motion/easing/wave.ts:141 (wave)
- scenario: Pass an instance with an own `depth = { x: 2 }` field and a side-effect-free `get shape(): WaveShape { return 'square'; }` to `wave<null, { x: number }>(1000, options)`. At phase 0 the patch writes 0 because the spread drops the getter and the plan defaults to sine. Reading the supplied shape should make the patch write 2, as it does when the same options instance is used as a copy's replacement `wave`. Getter-backed `cycles` and `phase` are dropped the same way.
- evidence: read
- severity: low
- size: function
- cause: spreading options captures only enumerable own properties
- confidence: sure

## A copied wave accepts an inherited kit channel the constructor refuses
- where: src/values/motion/easing/wave.ts:106 (planOf)
- scenario: Define `class ScaleKit { get x() { return mul(); } }`. A square wave with `depth: { x: 0.25 }` and `kit: new ScaleKit()` is refused by `keptKit` because the channel is inherited. Attach the same options as replacement `wave` data to a spread copy of a kitless wave with the same writes, then cue it on a mix with `x: mul()`. The plan reads the inherited channel and the cue accepts it, starting at 1.25. Replacement wave options should apply the same own-channel check as the constructor.
- evidence: read
- severity: low
- size: function
- cause: replacement wave kits bypass own-channel validation
- confidence: sure

## Files read

src/values/motion/easing/wave.ts

<!-- done: 2 findings, files read: 1 -->
