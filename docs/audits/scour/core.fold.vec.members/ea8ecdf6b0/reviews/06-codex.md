## Packed affine drifts decide whether to stop using matrix entries
- where: src/engine/fold/vec/memberspace.ts:257 (spaceOfMembers release)
- scenario: Cue a zero-stiffness, zero-damping spring on `vec([sum(), affine()])` with `settle: 0.1` and `settleBy: 'length'`. Start at `[0, 0.1, 0, 0, 0.1, 0, 0]` with velocity `[0, 0, 0.02, -0.02, 0, 0, 0]`. The launch sees a raw speed of about 0.028 and zeros the velocity. In the affine solver's coordinates the velocity is a pure rotation of 0.2 radians per second, so the drift should keep rotating. With just a scalar and an affine, the composite omits its release hook entirely. Adding a quaternion installs the hook, but the affine still falls through to raw entries.
- evidence: read
- severity: medium
- fix: src/values/geometry/affine.ts, src/values/geometry/parts.ts
- size: design
- cause: affine stretches expose no release conversion into their solve coordinates
- confidence: sure

## A role member that omits a vector can change how other members blend it
- where: src/engine/fold/vec/axes.ts:137 (markAxial)
- scenario: With lanes disabled, give `vec(2, sum())` a custom `lerp` that holds the first value until the second gets full weight, as the packed-member tests do for a nested vector. Cue two equal-weight alternatives in one role returning `v: [2, 4]` and `v: [6, 8]`. The role holds `[2, 4]`. Add a third alternative whose declared writes include `v` and another channel, whose axes include `v: [1, 0]`, and whose sampled delta writes only the other channel. The role now returns `[4, 6]` for `v`. The omitted vector still marks the slot axial, bypassing the vector's lerp for the two alternatives that actually write it.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts
- size: function
- cause: axial resolution is selected from declared weights without checking the sampled delta
- confidence: sure

## Files read
src/engine/fold/vec/axes.ts
src/engine/fold/vec/member-value.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts

<!-- done: 2 findings, files read: 4 -->
