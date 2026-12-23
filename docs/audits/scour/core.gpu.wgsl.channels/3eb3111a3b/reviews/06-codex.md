## Hard mix turns ordinary complementary inputs black on the GPU
- where: src/gpu/wgsl/over.ts:30 (AXES.hardMix)
- scenario: Lay a full-opacity linear gray layer of 0.9 over a linear gray base of 0.1 using the documented blits_lay helper. The CPU hardMix rule tests 0.1 + 0.9 >= 1 and returns white. The shader compares the smaller component to 1 minus the larger one. Packed 0.9 subtracts to about 0.100000024 while packed 0.1 is about 0.100000001, so the shader returns black on all three axes.
- evidence: read
- severity: medium
- size: line
- cause: subtractive comparison moves the hard-mix boundary
- confidence: sure

## A frozen staggered subject reports clock hold time as its shader lag
- where: src/gpu/wgsl/timing.ts:196 (blits_take)
- scenario: Use shaderPatch with a read callback and WGSL that each output lag, a subject staggered by 200 ms, and freeze before the voice starts. At voice time 100 ms the CPU supplies the subject's configured 200 ms delay, while the GPU subtracts the held clock at voice time zero and reports 100 ms. The GPU lag changes frame by frame while the configured stagger stays fixed. The motion runner separately uses clock_lag and needs the hold correction there.
- evidence: read
- severity: medium
- size: line
- cause: configured delay reconstructed from the frozen clock
- confidence: sure

## Rounding a role's nearly opposite angle turns its midpoint into the opposite direction
- where: src/gpu/wgsl/channels.ts:152 (blits_role_turn)
- scenario: Two equal-weight voices in one role write a 360-degree angle, at 0 and 179.999999 degrees. The CPU's meanTurn sees the positive arc and returns approximately +90 degrees. The GPU packs the second angle as 180 and classifies the pair as exactly canceling. It averages the wrapped representatives 0 and -180 and returns -90 degrees. An angle approaching the opposite direction from the positive side therefore changes the shown direction by half a turn before the CPU's cancellation point.
- evidence: read
- severity: low
- size: design
- cause: f32 packing erases the side of the role's antipode
- confidence: sure

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 3 findings, files read: 6 -->
