## A copied wave can use a different kit from the one cue checks
- where: src/values/motion/easing/wave.ts:89 (planOf)
- scenario: Build a square wave against a sum channel, then copy the patch with only its wave kit changed to mul for that channel. Cueing on the original sum kit succeeds because cue checks the original top-level kit, but the wave adds the mul rest of 1 to every sample. Cueing on the mul kit instead rejects the patch even though its wave plan uses that kit.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/types/patch.ts
- size: design
- cause: independent kit fields for planning and cue validation
- confidence: sure

## A copied wave bypasses the starting-phase range check
- where: src/values/motion/easing/wave.ts:71 (planOf)
- scenario: Copy a square wave with `wave: { ...p.wave, phase: 1.25 }` and cue it without changing its writes. It plays with the same starting position as phase 0.25, while constructing the same options with wave refuses 1.25. The documented copy path should enforce the same phase range.
- evidence: read
- severity: low
- fix:
- size: function
- cause: phase validation lives only in the factory
- confidence: sure

## A wave can emit values outside a numeric literal channel's declared type
- where: src/values/motion/easing/wave.ts:27 (WaveOptions)
- scenario: A caller declares `{ level: 0 | 1 }` for a binary level and creates a square wave with `depth: { level: 1 }`. The call typechecks, but reading the patch in the second half returns `{ level: -1 }` through an API typed as returning a partial of that binary level record.
- evidence: read
- severity: low
- fix:
- size: design
- cause: depth accepts numeric subtypes that cannot represent arbitrary samples
- confidence: sure

## Files read

src/values/motion/easing/wave.ts

<!-- done: 3 findings, files read: 1 -->
