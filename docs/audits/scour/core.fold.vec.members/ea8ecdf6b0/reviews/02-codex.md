## Member-resolved roles ignore the enclosing vector's fold
- where: src/engine/fold/vec/axes.ts:244 (foldTaken)
- scenario: Give `vec([angle(), sum()])` a custom `fold` and `copy`, following the packed custom accumulator test in `test/engine/fold/vec-members.test.ts`. Cue one full-weight contribution first without a role and then in a fresh mix as the sole voice in a role. With lanes off the first cue invokes the vector's fold, but the second writes directly through the member channels and never invokes it, even though both axes take the same full weight.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: per-axis application bypasses the vector's fold even when the taken weights match
- confidence: sure

## A heading makes a role bypass the nested vector's custom interpolation
- where: src/engine/fold/vec/axes.ts:198 (resolveMembers)
- scenario: Extend the custom nested lerp test in `test/engine/fold/vec-members.test.ts` to use `vec([angle(), sum()])` as the inner vector, retaining its step-at-end lerp. Cue two equally weighted alternatives in one role with identical headings and inner sum values of 0 and 10. The role yields 5 on that sum axis because it recurses into the inner vector. The channel's declared lerp yields 0 there at half weight.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/rolefold.ts
- size: design
- cause: recursive heading resolution bypasses the nested vector's lerp
- confidence: sure

## A moving rotation can make a nearby straight axis snap early
- where: src/engine/fold/vec/memberspace.ts:196 (spaceOfMembers, solve)
- scenario: Adapt the straight-axis settling test in `test/engine/fold/vec-members.test.ts` to `vec([sum(), quat()])`, starting the straight axis at 0.08 and the rotation one radian from its goal, with zero velocity and `settle: 0.1`. At release the straight axis snaps to 0 while the stretch reports it is still moving. In an ordinary vector, an axis equally close keeps its solved position while another axis is outside the threshold. The straight axis should retain its solved position until the stretch can land.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the straight-axis snap checks only the straight stretches
- confidence: sure

## Packed transforms after the first 24 lose their retarget form
- where: src/engine/fold/vec/memberspace.ts:82 (spaceOfMembers)
- scenario: Animate a packed vector with 25 affine transforms as members. Retarget two identical transforms at indices 0 and 24 when their x scales are negative, toward the same nearby target. The first transform carries its alternate decomposition across the retarget. The 25th starts with form 0, which can switch the decomposition and change how it travels through zero. Both members should preserve the form across the same retarget, or the unsupported width should be refused.
- evidence: read
- severity: low
- fix: src/values/motion/laws/stretch.ts, src/values/motion/motions.ts
- size: design
- cause: form bits are silently truncated to the run flag capacity
- confidence: likely

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/member-value.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts

<!-- done: 4 findings, files read: 4 -->
