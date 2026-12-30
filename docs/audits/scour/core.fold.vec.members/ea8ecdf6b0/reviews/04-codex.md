## A packed drift can stop an affine rotation above its settle speed
- where: src/engine/fold/vec/memberspace.ts:262 (release)
- scenario: Use a zero-stiffness, zero-damping spring on `vec([affine(), quat()])` with `settleBy: 'length'` and `settle: 0.05`. Start the affine at `matrix({ scale: 0.25 })`, give its matrix velocity as `[0, 0.02, -0.02, 0, 0, 0]`, and hold the quaternion still. The affine solver sees a rotation rate of 0.08 rad/s. Release measures the two matrix entries instead, getting about 0.028, and zeros the velocity before the solver sees it. The transform should keep rotating.
- evidence: read
- severity: medium
- fix: src/values/geometry/affine.ts, src/values/geometry/parts.ts
- size: function
- cause: affine release uses stored matrix rates as solve coordinates
- confidence: sure

## Retargeting drops the affine form of the twenty-fifth packed transform
- where: src/engine/fold/vec/memberspace.ts:82 (spaceOfMembers)
- scenario: Extend the packed affine overshoot test in `test/values/geometry/motion-spaces.test.ts` to a rig of 25 transforms and put the transform that overshoots its target scale at index 24. Retarget the spring at 240 ms to its existing target as in the test. That transform gets form 0 even though it is moving in the second form, because only the first 24 transforms get a form bit. Its trajectory can turn away from the uninterrupted one even though the target did not change.
- evidence: read
- severity: low
- fix: src/values/motion/laws/stretch.ts
- size: design
- cause: form-bearing members beyond the packed flag capacity are silently omitted
- confidence: likely

## Resolving a nested heading can bypass the nested vector's custom interpolation
- where: src/engine/fold/vec/axes.ts:198 (resolveMembers)
- scenario: Use `vec([vec([angle(), sum()]), sum()])` with a replacement `lerp` on the inner vector that interpolates the heading normally and keeps the first value of its straight component until full weight. In a lane-free mix, cue `[0, 2, 0]` and `[0, 10, 0]` in the same role at 0.5 each. The straight component comes out 6 because the heading makes the role descend into the inner vector and call the stock sum interpolation. The straight component should stay at 2 under the inner channel's interpolation.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/rolefold.ts
- size: design
- cause: circular resolution bypasses the enclosing vector's lerp for straight axes
- confidence: sure

## A role member changes interpolation on a channel it omits
- where: src/engine/fold/vec/axes.ts:144 (markAxial)
- scenario: Give a lane-free mix a `vec(2, sum())` channel `v` with a custom lerp that holds the first vector until full weight. Two voices in one role write `[2, 4]` and `[10, 12]` at weight 0.5 each, so the role reads `[2, 4]`. Add a third role member that declares `v` in its writes and has `axes: { v: [1, 0] }`, but on this frame writes only another channel. Its axis declaration makes the other two contributions resolve through the scalar members' lerps, changing `v` to `[6, 8]` even though the third voice left `v` alone.
- evidence: read
- severity: medium
- size: function
- cause: axial planning uses declared weights without checking the current delta
- confidence: sure

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/member-value.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts

<!-- done: 4 findings, files read: 4 -->

