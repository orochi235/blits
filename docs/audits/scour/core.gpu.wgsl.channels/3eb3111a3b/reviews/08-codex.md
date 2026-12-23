## Hue handoffs without packed direction can take the opposite half of the wheel
- where: src/gpu/wgsl/lch.ts:45 (blits_lerp_lch)
- scenario: Give two equal-weight members of an ink(difference()) role OKLab contributions [0.6, 0, 0.15, 1] and [0.6, -0.000000001, -0.15, 1]. On the CPU the second hue is just below -π/2, so the delta from +π/2 wraps to a positive half-turn and the midpoint has negative a. In WGSL those hues can round to ±π/2, making the delta exactly negative π and leaving it unwrapped. The midpoint then has positive a, a visibly different color. Keys carry a direction to correct this case, while the role call in travel supplies zero.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: hue direction decided after rounding both angles
- confidence: likely

## Opposite headings can choose the wrong side of the wheel during a role handoff
- where: src/gpu/wgsl/channels.ts:153 (blits_role_turn)
- scenario: Blend role members at 0° and 180° with weights 0.5 and 0.50000001, respectively, as can occur just to one side of a crossfade's midpoint. The CPU's meanTurn anchors the arc on the heavier 180° member and produces approximately +90° after folding. Both GPU weights round to 0.5, so the antipodal tie branch averages the canonical headings 0° and −180° and produces −90°. The resulting orientation flips by half a turn.
- evidence: read
- severity: low
- fix: src/gpu/eligible.ts, src/gpu/row-clock.ts, src/gpu/table.ts, src/gpu/kernel.ts
- size: design
- cause: antipodal tie decided from rounded weights
- confidence: sure

## A long stagger across short passes can lose a whole pass away from a seam
- where: src/gpu/wgsl/timing.ts:93 (blits_clock)
- scenario: Adapt the named stagger and shader from test/gpu/stagger.gpu.ts to a 0.5 ms repeating pass, subject delays of 0 and 10000000.5 ms, and sync at 12000000.25 ms. Have the shader report phase and use pass_index % 2i to differentiate adjacent passes. The delayed subject's elapsed time is 1999999.75 ms, so the CPU reads odd pass 3999999 at phase 0.5. The GPU row is based at pass 24000000, so the subject needs relative pass −20000001. Its high clock component is −10000000 and its residual is −0.25. The quotient starts at −20000000 and subtracting 1 rounds to the same f32, so the GPU reads even pass 4000000 at phase 0. Moving one f32 step on the normalized phase leaves the CPU inside its pass.
- evidence: read
- severity: low
- fix: src/gpu/eligible.ts
- size: function
- cause: relative pass index stored in f32 past its consecutive integer range
- confidence: sure

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 3 findings, files read: 6 -->
