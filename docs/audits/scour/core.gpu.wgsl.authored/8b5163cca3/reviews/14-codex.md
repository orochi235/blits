## Length settling can stall a drift that the CPU released moving
- where: src/gpu/wgsl/closed.ts:211 (solved)
- scenario: Cue a two-axis spring at [0, 0] with zero stiffness and damping, settleBy 'length', settle 5, and velocity [3 + 1e-8, 4]. The CPU keeps the release velocity because its length is greater than 5. The GPU row rounds it to [3, 4], so the shader sees speed 5 and snaps back to the origin until the distance itself exceeds 5. At 500 ms the GPU gives [0, 0] while the CPU has moved about [1.5, 2].
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/closed.ts
- size: function
- cause: shader repeats the drift release settle decision in f32
- confidence: sure

## Files read
src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/members.ts
src/gpu/wgsl/source.ts
<!-- done: 1 findings, files read: 6 -->
