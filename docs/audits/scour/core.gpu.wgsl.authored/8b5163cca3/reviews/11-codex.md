## Length-settled drift can stay frozen on the GPU while it moves on the CPU
- where: src/gpu/wgsl/closed.ts:211 (solved)
- scenario: Release a two-axis spring with zero stiffness and damping, settleBy 'length', settle 1, and velocity [1, 0.0001] from [0, 0]. The CPU release keeps the velocity because its length exceeds 1, and after 500 ms the CPU reports [0.5, 0.00005]. The shader's sum of squared speeds rounds to 1 in f32, the displacement is still inside the settle radius, and the shader snaps both axes back to their origin. The moving drift should retain its displacement.
- evidence: read
- severity: medium
- fix: src/gpu/run-row.ts, src/gpu/runners/motion.ts
- size: function
- cause: a rounded length test reverses the CPU's drift release decision
- confidence: sure

## Copying a subject loses access to fields with valid blits_ names
- where: src/gpu/wgsl/members.ts:25 (memberOf)
- scenario: Declare a subject field named blits_gain and return it from a shaderPatch as `let sample = subject; out.v = sample.blits_gain;`. The generated Subject declares blits_blits_gain, and only subject.blits_gain would be rewritten. The valid field name fails to resolve on the copy, though the two reads should yield the same field.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/authored.ts, src/gpu/kernel.ts
- size: design
- cause: members with the escape prefix are renamed even when their names are valid WGSL
- confidence: sure

## Files read
src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/members.ts
src/gpu/wgsl/source.ts

<!-- done: 2 findings, files read: 6 -->
