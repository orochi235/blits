## Wave construction drops options supplied by class accessors
- where: src/values/motion/easing/wave.ts:141 (wave)
- scenario: Pass a class instance with an own `depth = { x: 2 }` and a prototype getter `get shape(): WaveShape { return 'square'; }` as the options to `wave<null, { x: number }>(100, options)`. Sampling at phase 0 returns x = 0 because spreading the instance omits its shape and the plan defaults to sine. It should return x = 2 for the supplied square shape. The same options object used as the wave metadata of a spread copy retains the getter and plays square.
- evidence: read
- severity: low
- fix:
- size: function
- cause: spread snapshots only enumerable own options
- confidence: sure

## A copied wave accepts inherited kit channels the factory refuses
- where: src/values/motion/easing/wave.ts:107 (planOf)
- scenario: Use a kit class with `get x() { return mul(); }` as `wave.kit` when copying an existing square wave that writes x and has no top-level kit. The copy can be cued in a mix with x as a mul channel and swings around 1. Passing the same kit to the wave factory throws because x is inherited. The copy should enforce the same own-channel rule before using the kit.
- evidence: read
- severity: low
- fix:
- size: line
- cause: copied wave kits bypass the factory's kit validation
- confidence: sure

## Files read

src/values/motion/easing/wave.ts

<!-- done: 2 findings, files read: 1 -->
