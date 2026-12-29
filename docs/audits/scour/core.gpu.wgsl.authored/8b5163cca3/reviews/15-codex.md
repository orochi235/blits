## Length-based settling can snap a glide to its goal at release
- where: src/gpu/wgsl/closed.ts:211 (solved)
- scenario: Take the release case in test/gpu/motion.gpu.ts that uses velocity 0.1 + 0.2 and settle 0.3. Run it as a two-axis glide from [0, 0] with velocity [0.1 + 0.2, 0], ms 1000, and settleBy 'length'. At release the CPU's distance and speed each exceed 0.3, so it shows the origin. The packed distances, speeds, and threshold round to the same f32. The shader considers the glide settled and shows the goal about 0.3 units away. putRun's release guard only applies to positive, per-axis settle thresholds.
- evidence: read
- severity: medium
- fix: src/gpu/run-row.ts
- size: function
- cause: initial length-based settle comparison uses rounded row data
- confidence: sure

## A tween can lose its remaining travel before its Bézier finishes
- where: src/gpu/wgsl/closed.ts:172 (easedLaw)
- scenario: Tween a position from 2000 to 0 over 16384 ms with ease { bezier: [0, 0, 0, 1] } and sample at 16381 ms. Progress is exactly representable in f32. The Bézier's parameter is near 1 - 2^-14 and its remaining share is about 1.12e-8, so the CPU position is about 2.24e-5. That share is smaller than half an f32 step below 1. The shader returns the eased fraction near 1 and loses the remaining share before interpolation. An eased fraction of 1 yields 0 and the next f32 below it gives about 1.19e-4. The curve is smooth here, with no jump or rounded sample time.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/easing.ts
- size: design
- cause: eased progress near one rounds away its complement
- confidence: sure

## A channel named binding_array is emitted as a reserved WGSL member
- where: src/gpu/wgsl/members.ts:2 (memberOf)
- scenario: Use a numeric channel named binding_array and a shaderPatch with writes: ['binding_array'] and body out.binding_array = phase;. The name passes the identifier check and memberOf leaves it unchanged in both the output struct and the assignment. WGSL reserves binding_array, so the generated module fails validation. The member needs the same escaping as the other reserved names.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/members.ts
- size: line
- cause: missing reserved word in TAKEN
- confidence: likely

## Copying a subject hides fields with valid names beginning blits_
- where: src/gpu/wgsl/members.ts:25 (memberOf)
- scenario: Declare fields { blits_gain: 'f32' } and change a shader from out.y = subject.blits_gain; to let s = subject; out.y = s.blits_gain;. The direct access works, but the copy still has the generated member blits_blits_gain. boundMembers rewrites only the direct subject receiver, so the copied access fails validation. The same applies when reading a copy of out through a valid blits_ channel name.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/authored.ts, src/gpu/kernel.ts
- size: design
- cause: blanket prefix escaping changes valid members on copied structs
- confidence: sure

## Files read

src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/members.ts
src/gpu/wgsl/source.ts
<!-- done: 4 findings, files read: 6 -->
