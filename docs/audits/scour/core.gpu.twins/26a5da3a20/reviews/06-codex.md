## A confirmed mismatch for two cues of one shader suppresses checks of a single partial cue
- where: src/gpu/twins.ts:307 (Twins.evidence)
- scenario: Cue the same shader patch twice at half weight on a sum channel. For a shader whose WGSL and JS disagree, let the shared fold warn after two different phases. Fade one cue out and leave the other at half weight. Both configurations use the same completed shared check because the two patch keys were deduplicated. The remaining cue should get the ongoing partial-weight checks for its own contributor set.
- evidence: read
- severity: low
- fix:
- size: design
- cause: shared check keys discard contributor multiplicity
- confidence: sure

## A steep key crossing zero passes the f32 check despite exceeding tolerance inside the segment
- where: src/gpu/strays.ts:90 (lineStrays)
- scenario: On a sum track, use straight keys of -1000 at phase 0.75 and +1000 at phase 0.7578125. The edge bins pass because the relative tolerance near either key is about 0.1. At phase 0.75390625 + 2^-26, the GPU receives the exact midpoint and outputs 0, while the CPU outputs about 0.003815. That error exceeds the roughly 0.001 tolerance at the crossing, so the segment should stay on the CPU.
- evidence: read
- severity: low
- fix:
- size: function
- cause: endpoint sampling ignores the smaller tolerance near a zero crossing
- confidence: sure

## A linear easing that holds an angle after a jump can round to the opposite side of the cut
- where: src/gpu/turns.ts:62 (heldAngleStrays)
- scenario: Key an angle from 170° to -170° with easing `{ linear: [[0, 0.25], [0.49999999, 0.25]] }`. At phase 0.75 the CPU holds about +179.9999998°. The GPU packs the upper eased level to 0.5, reconstructs the angle from offset 0, and holds -180°. The doubled input is skipped by the flat-segment scan even though the last level persists after the jump and needs the cut check.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: held-angle checks omit constant extrapolation after a doubled endpoint
- confidence: sure

## A different vector width can prime the angle-pair cache with the wrong answer
- where: src/gpu/facing.ts:176 (facing)
- scenario: Use two kit-independent, two-axis keys patches holding `[10, 0]` and `[189.999999, 0]` on one role and channel. First cue the pair in a GPU mix configured with three angle axes on that channel. Eligibility still asks about the pair, and the stop reader finds no usable three-axis values, caching null. Reuse the same patches in a two-axis mix. The cached null lets the GPU take the equal-weight first axis to -80° after packing, while the CPU takes it to about +100°. The result should depend on the current kit, regardless of which mix checked the pair first.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: pair cache key omits the stop width
- confidence: sure

## Two cues swapping phases cannot confirm a twin mismatch
- where: src/gpu/twins.ts:310 (Twins.evidence)
- scenario: Cue one authored shader patch twice, with both cues feeding the same sum at half weight and the WGSL consistently returning a different value from the JS. Sample both in their first pass at phases 0.1 and 0.3, then seek the two cues to each other's positions and sample again. Every voice has moved and both folds disagree, but the comparison skips the second sample because it tags places with the shared patch identity. Alternating between those positions keeps the mismatch unconfirmed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: phase evidence identifies the patch instead of the cue
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/strays.ts
src/gpu/turns.ts
src/gpu/twins.ts

<!-- done: 5 findings, files read: 4 -->
