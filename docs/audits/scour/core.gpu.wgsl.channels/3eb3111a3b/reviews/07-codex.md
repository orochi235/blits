## Hard mix turns an axis off when complementary components should turn it on
- where: src/gpu/wgsl/over.ts:30 (blits_axis)
- scenario: Call the documented `blits_lay` with the hard-mix tag and a fully opaque layer, using 0.1 for a linear base component and 0.9 for its layer component. The CPU rule adds them to 1 and turns the channel on. The shader subtracts the packed 0.9 from 1, giving about 0.100000024, which exceeds the packed 0.1 and turns the channel off.
- evidence: read
- severity: medium
- size: function
- cause: rounded subtraction changes the blend threshold
- confidence: sure

## An angle role can take the opposite half of the circle for a whole handoff
- where: src/gpu/wgsl/channels.ts:147 (blits_role_turn)
- scenario: Give a two-member role equal weights on a degree channel. Use constant shader patches whose JS values are 0 and 179.999999 and whose WGSL returns those same authored literals. The CPU takes the positive arc and gives about +90 degrees. The second shader value rounds to 180, is normalized to −180, and hits the equal-weight antipode branch, giving −90. The disagreement persists while the role is held at those weights.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts, src/gpu/eligible.ts
- size: design
- cause: rounded angle loses which side of the half turn the member occupied
- confidence: sure

## A hue role can interpolate through the opposite hue even when its members are held
- where: src/gpu/wgsl/lch.ts:44 (blits_lerp_lch)
- scenario: Use two constant keys voices at equal weight in an `ink(overlay())` role. Give their OKLab stops `[0.6, 0.1, -2e-9, 1]` and `[0.6, -0.1, 1e-9, 1]`. The CPU's raw hue delta is about π + 1e-8, so it wraps and the midpoint has a negative b axis. With nearest-f32 results the raw shader delta rounds to the same f32 as its π threshold, so the strict comparison keeps the positive arc and the midpoint has a positive b axis. The role supplies zero direction, so the per-segment correction available to keys cannot restore the arc. Moving time by an f32 step cannot change these constant stops.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/lch.ts, src/gpu/wgsl/channels.ts, src/gpu/eligible.ts
- size: design
- cause: role hue direction depends on the rounded atan2 boundary
- confidence: likely

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 3 findings, files read: 6 -->
