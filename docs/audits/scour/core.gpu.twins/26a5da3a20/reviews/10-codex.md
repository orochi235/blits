## Linear easing eligibility misses excessive error where a steep ramp crosses zero
- where: src/gpu/strays.ts:91 (lineStrays)
- scenario: Use a linear easing with a plateau at -100 until phase 0.5 + 2^-26, a ramp to +100 at phase 0.5 + 2^-10 + 2^-26, and then a plateau through phase 1. Both ramp endpoints pack down by 2^-26. The tested ramp ends and their nearby bins stay within the roughly 0.011 tolerance there, but at phase 0.5 + 2^-11 the packed ramp gives 0 and the exact ramp gives about -0.00305, outside the roughly 0.001 tolerance there. The curve is accepted for GPU use where the packing check should reject it.
- evidence: read
- severity: low
- fix: src/gpu/strays.ts
- size: function
- cause: endpoint checks assume a constant error allowance
- confidence: sure

## Angle packing misses a held level before a linear easing's opening jump
- where: src/gpu/turns.ts:62 (heldAngleStrays)
- scenario: Key an angle of 170 to -160 degrees using linear points [[1/3 - 1e-9, 0.5], [0.7, 0.5], [1, 1]]. At phase 0.25 both easing implementations use the first output as a held level. The CPU angle is just under +180, but the rounded level and the GPU blend of arc offsets -10 and +20 puts it on the -180 side. At partial weight the two folds give opposite signed contributions. The guard skips the equal-input pair and admits this sustained mismatch.
- evidence: read
- severity: medium
- fix: src/gpu/turns.ts
- size: function
- cause: held levels detected only between distinct inputs
- confidence: sure

## A rounded subject weight can permanently pass a twin check at partial weight
- where: src/gpu/twins.ts:110 (takesOf)
- scenario: Give a lone authored shader a per-subject input weight of 0.99999999. The CPU keeps that weight while the packed weight handed to takesOf is 1. An agreeing fold marks the check complete as full-weight evidence. If the same shader later reaches actual weight 1 and its JS and WGSL disagree, the completed check skips it. The first fold should have left the lone check open.
- evidence: read
- severity: low
- fix: src/gpu/side.ts
- size: function
- cause: full-weight evidence uses rounded subject weights
- confidence: sure

## Twin readbacks can accumulate without an in-flight limit
- where: src/gpu/twins.ts:195 (compare)
- scenario: In development, repeatedly cue new bindings of one shader while a busy GPU still has earlier maps pending. A new bound patch gets a fresh check even when earlier checks remain pending, so each fold can allocate another staging buffer sized for the entire output. The pending set has no limit and grows for as long as submissions outpace mapping. The diagnostic should skip or defer new samples when its staging capacity is occupied.
- evidence: read
- severity: low
- fix: src/gpu/twins.ts
- size: function
- cause: pending checks limit each binding independently
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/strays.ts
src/gpu/turns.ts
src/gpu/twins.ts

<!-- done: 4 findings, files read: 4 -->
