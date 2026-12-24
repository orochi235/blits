## A copied wave can bypass the kit check for the rest it uses
- where: src/values/motion/easing/wave.ts:89 (planOf)
- scenario: Make an x wave with a sum kit, then use the supported spread-copy pattern to replace its wave options with `wave: { ...original.wave, depth: { x: 0.25 }, kit: kit({ x: mul() }) }`. The plan uses the new rest of 1, but the copied patch still declares the original sum kit. Cueing it in a sum mix passes the kit check and adds a baseline of 1. The kit checked at cue should agree with the kit used to compute the wave's rest, or cue should reject the inconsistent copy.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: independent kit fields for sampling and compatibility
- confidence: sure

## The options snapshot drops inherited shape settings
- where: src/values/motion/easing/wave.ts:113 (wave)
- scenario: Pass an instance of `class Pulse { depth = { x: 2 }; get shape(): WaveShape { return 'square'; } }` as the options for a numeric x wave. The instance satisfies WaveOptions and always returns square, but its prototype getter is omitted by the spread. The wave samples x as 0 at phase 0, where the requested square wave returns 2.
- evidence: read
- severity: low
- size: line
- cause: snapshot copies only own enumerable option fields
- confidence: sure

## Files read

src/values/motion/easing/wave.ts

<!-- done: 2 findings, files read: 1 -->
