## A copied wave can play around a different channel rest from the one cue checks
- where: src/values/motion/easing/wave.ts:88 (planOf)
- scenario: Build an x wave against a sum kit, then use the documented patch copy to replace its wave options with the same depth and a mul kit. Cue the copy on the original sum mix. The copy keeps the original top-level kit, so cue accepts it, but the wave reads the replacement kit and emits 1 at phase zero. The mix receives a constant offset at a point where the wave has zero swing. Cue should check the kit used to plan the wave and reject the mismatch.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/types/patch.ts
- size: function
- cause: separate kit sources for sampling and cue validation
- confidence: sure

## A wave copy bypasses the documented phase range
- where: src/values/motion/easing/wave.ts:71 (planOf)
- scenario: Use the documented copy with replacement wave options to set the starting phase from a numeric phase field. A phase of 1.05 passes plan construction and cue and plays as 0.05. The same value supplied to wave() raises the documented range error. The copy should apply the same phase check when it first takes its options.
- evidence: read
- severity: low
- fix:
- size: function
- cause: numeric option checks run only in the constructor
- confidence: sure

## Editing a caller-owned kit changes cue compatibility for an already-planned wave
- where: src/values/motion/easing/wave.ts:136 (wave)
- scenario: Build an x wave with a mutable channel map `{ x: sum() }`, then replace the map's x entry with `mul()` before building and cueing on a new mix from that map. The original wave cached the sum rest of 0, but its kit reference now advertises mul, so cue accepts it and a sine wave at phase zero contributes 0 to a multiplication channel. The original wave was built for sum and should still be checked against sum.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: captured rests paired with a live channel map
- confidence: sure

## Files read

src/values/motion/easing/wave.ts

<!-- done: 3 findings, files read: 1 -->
