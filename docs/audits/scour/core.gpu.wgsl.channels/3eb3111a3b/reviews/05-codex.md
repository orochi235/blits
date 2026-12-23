## Rounding near-opposite headings can reverse a role's visible direction
- where: src/gpu/wgsl/channels.ts:152 (blits_role_turn)
- scenario: Give two equally weighted members of one role headings 0 and 179.999999 degrees on angle(). The CPU's mean takes the shorter positive arc and folds to about +90 degrees. The GPU receives exactly 180 for the second heading, enters its cancellation branch, and folds to -90 degrees. A heading produced just below the half turn by interpolation can therefore point in the opposite direction even with both voices held at fixed times.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts, src/gpu/kernel.ts
- size: design
- cause: rounded headings determine antipodal cancellation
- confidence: sure

## A role can crossfade near-opposite ink hues around the opposite side of the wheel
- where: src/gpu/wgsl/channels.ts:368 (travel)
- scenario: Take the near-opposite ink contributions from test/gpu/color.gpu.ts, [0.6, 0.1, 0.1, 1] and [0.6, -0.1, -0.0999999999, 1], and put them in equal-weight ink(screen()) role members. Changing the last chromatic component of the second color to -0.1000000001 reverses the CPU half-turn direction and gives the opposite midpoint hue. Both second colors pack to identical f32 inputs, and the role passes sense 0.0 to blits_lerp_lch, so the GPU gives the same midpoint in both cases. The keys path already preserves the direction for these endpoints.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts, src/gpu/wgsl/lch.ts
- size: design
- cause: role interpolation has no pre-rounding hue direction
- confidence: sure

## Large stagger offsets can erase the pass correction and leave the phase at zero
- where: src/gpu/wgsl/timing.ts:93 (blits_clock)
- scenario: Run a beginless reverse loop of a 0.25 ms linear keys patch with registered stagger delays of 0 and 10,000,000.5 ms, within the supported delay spread. When the leading subject's raw time is -0.125 ms, the row base is -0.25 ms and the delayed subject's rebased time is -10,000,000.375 ms. The GPU retains -0.375 in the low part and detects that its quotient of -40,000,000 is too high, but subtracting 1 from that f32 leaves it unchanged. The remainder clamps to zero instead of giving phase 0.5, even though the CPU time is halfway through the pass and lies far outside the documented seam tolerance.
- evidence: read
- severity: low
- fix: src/gpu/eligible.ts, src/gpu/row-clock.ts
- size: design
- cause: pass offset correction uses a float too coarse to represent adjacent passes
- confidence: sure

## Files read
src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 3 findings, files read: 6 -->
