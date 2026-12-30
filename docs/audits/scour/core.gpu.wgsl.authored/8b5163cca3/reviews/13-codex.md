## A length-settled GPU spring can jump to its goal at release
- where: src/gpu/wgsl/closed.ts:211 (solved)
- scenario: Release a two-axis spring from [3, 4] toward [0, 0], with zero velocity, settleBy: 'length', and settle: 4.999999999999999. The CPU measures a distance of 5 and returns the release pose. The threshold packs as 5, and the row's axis-wise rounding guard skips length settling. The GPU computes sqrt(3 * 3 + 4 * 4) as 5 and immediately writes [0, 0]. At release it should preserve the CPU's decision, which depends on the length of the whole vector.
- evidence: read
- severity: medium
- fix: src/gpu/run-row.ts
- size: design
- cause: length settling loses the CPU release decision when the threshold rounds up
- confidence: sure

## A rounded subject coordinate can make a table read the next cell
- where: src/gpu/wgsl/authored.ts:269 (tableHelper)
- scenario: Give a shader patch a 4×1 table [10, 20, 30, 40] and a subject whose x is computed as 0.3 / 0.1. Read table_grid(subject.x, 0) in WGSL and params.grid(subject.x, 0) in at. The CPU floors 2.9999999999999996 to 2 and returns 30, while the uploaded field is 3 in f32 and the GPU returns 40. The table contract says both lookups floor the coordinate, but they floor different representations of the same subject data. This happens at a small cell boundary with a fractional coordinate, independently of time.
- evidence: read
- severity: medium
- fix: src/gpu/shader-patch.ts, docs/schema.html
- size: design
- cause: CPU lookup and GPU lookup floor coordinates at different precision
- confidence: sure

## Copying subject can change which field a member expression reads
- where: src/gpu/wgsl/members.ts:25 (memberOf)
- scenario: Declare the subject fields cast and blits_cast, and give them values 2 and 7. The body expression subject.blits_cast reads 7 because boundMembers rewrites it to subject.blits_blits_cast. After let s = subject, s.blits_cast reads 2 because the struct gives that physical name to cast and s is outside the rewrite. Copying subject should preserve the meaning of the valid WGSL field name blits_cast.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/authored.ts, src/gpu/kernel.ts
- size: design
- cause: member names are encoded on the struct and rewritten only on the original receiver
- confidence: sure

## Files read

src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/members.ts
src/gpu/wgsl/source.ts

<!-- done: 3 findings, files read: 6 -->
