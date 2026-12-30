## A packed tuple mean without a width receives scalar arguments
- where: src/engine/fold/vec/vec.ts:208 (vec)
- scenario: Build vec([mean<[number, number]>({ lerp: (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u] }), mean()]) and cue two equally weighted writers of [2, 4, 6] and [4, 6, 8]. The public overload types the result as a three-number vector, and mean documents its optional width as needed for column pulls. The constructor sees two scalars, so interpolation passes 2 and 4 to the tuple lerp and stores its array result as one axis, returning [[NaN, NaN], 5] instead of [3, 5, 7]. Packing needs a known width for array members.
- evidence: read
- severity: medium
- fix: src/engine/fold/mean.ts
- size: design
- cause: packed overload accepts array means without stored width
- confidence: sure

## Packing a hex color into a wide vector lets keyed retargets bend its integer encoding
- where: src/engine/fold/vec/vecwide.ts:186 (vecWide)
- scenario: Use the documented keyed-color pattern last<number>({ lerp: mixHex }) from test/values/motion/keys.test.ts as vec([vec(1, last<number>({ lerp: mixHex })), vec(2, sum())]). Sample an outgoing patch whose first component changes between two integer blues, then cue keys from 'current' with a final stop whose blue equals the captured current blue. The wide lerp drops the nested lerp's discrete-axis marker. With identical color endpoints the derivative sampler returns zero for the color axis, so the retarget bend adds captured packed-integer velocity to the constant color and can emit fractional values. The color should hold its captured integer throughout that segment.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: discrete-axis interpolation metadata stops at wide vectors
- confidence: likely

## Files read

src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 2 findings, files read: 2 -->
