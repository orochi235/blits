## A wave can emit values outside a numeric literal channel's type
- where: src/values/motion/easing/wave.ts:27 (WaveOptions)
- scenario: Construct `wave<null, { level: 0 | 1 }>(1000, { depth: { level: 1 } })` and sample at phase 0.75. The default sine returns `{ level: -1 }`, although the patch's declared output allows only 0 and 1. The depth type should refuse channels that cannot hold arbitrary numeric samples.
- evidence: read
- severity: low
- fix:
- size: design
- cause: numeric subtype accepted for unrestricted arithmetic
- confidence: sure

## A numeric depth supplied through a class getter is silently dropped
- where: src/values/motion/easing/wave.ts:113 (wave)
- scenario: Use `class Depth { get x() { return 2; } }` and pass `{ depth: new Depth() }` to `wave<null, { x: number }>`. The getter is stable and typechecks as a numeric depth. The spread ignores its prototype property, so the patch declares no writes and returns an empty delta at the sine peak instead of swinging x by 2.
- evidence: read
- severity: low
- fix:
- size: function
- cause: own enumerable snapshot drops a typed depth property
- confidence: sure

## Calling a copied wave's sampler without its receiver plays the original wave
- where: src/values/motion/easing/wave.ts:125 (at)
- scenario: Copy a square wave of depth 2 using the documented spread pattern, replacing its depth with 5. At phase 0.25, `copy.at(...)` returns 5, but `const { at } = copy; at(...)` with the same arguments returns 2. The public sampler type permits the detached call, but a copied sampler needs its patch receiver to sample the copy.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: design
- cause: receiver-dependent sampler exposed without a receiver requirement
- confidence: sure

## Files read
src/values/motion/easing/wave.ts

<!-- done: 3 findings, files read: 1 -->
