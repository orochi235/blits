## A one-element array channel is treated as a scalar member
- where: src/engine/fold/vec/vec.ts:163 (vec)
- scenario: Build `vec([vec(1, sum()), sum()])`. Its two-number rest should be `[0, 0]`, but the narrow constructor puts the inner array in the first slot. Folding or interpolating a flat value then sends a number to the inner vector and writes an array back into the flat output. Adding a quaternion to the outer vector selects the wide constructor, which instead drops the single-element member's result when it treats it as a scalar.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vecwide.ts, src/engine/fold/vec/members.ts, src/engine/fold/vec/axes.ts
- size: design
- cause: member value shape inferred from axis count
- confidence: sure

## Nested rest-less vectors lose their width
- where: src/engine/fold/vec/vec.ts:72 (vecOf)
- scenario: Build `inner = vec(2, scalar)` where `scalar` is a replacement channel without a rest, then build `vec([inner, sum()])`. The inner vector still represents two numbers, but it has no recorded width and `axesOf(inner)` returns 1. The parent routes the inner member through scalar arithmetic and produces a nested array instead of a flat three-number value. The same width loss occurs with tuple-form vectors containing a rest-less member.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vecwide.ts
- size: line
- cause: constructors omit the width of rest-less vectors
- confidence: sure

## Nested heading axes are lost when motion reads a vector's turns
- where: src/engine/fold/vec/members.ts:126 (memberTurns)
- scenario: Tween `vec([vec(2, angle()), sum()])` from `[350, 0, 0]` to `[10, 0, 0]`. The first heading should pass through 0 degrees, but neither nested angle reaches the outer channel's turn metadata. Its ordinary motion solver interpolates through 180 degrees.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts
- size: function
- cause: turns recorded only for immediate scalar members
- confidence: sure

## Nested quaternion members are skipped when carrying angular velocity
- where: src/engine/fold/vec/members.ts:114 (rotationsOf)
- scenario: Put `vec([sum(), quat()])` inside another vector and replace a moving voice on that channel while carrying velocity. The inner vector's motion still solves the quaternion on its sphere, but `rotationsOf` reports no rotation offset. Replacement therefore skips the quaternion angular-velocity handover for those four axes.
- evidence: read
- severity: medium
- size: function
- cause: rotation lookup stops at immediate members
- confidence: sure

## Equivalent nested angles and quaternion signs fail the rest check
- where: src/engine/fold/vec/members.ts:77 (restsIn)
- scenario: For `vec([sum(), vec([angle(), quat()])])`, a packed value `[0, 360, 0, 0, 0, -1]` represents rest. The nested member is compared component by component, so the rest predicate rejects the whole turn and negated identity quaternion that it accepts when those members are immediate.
- evidence: read
- severity: low
- size: function
- cause: rest comparison stops at immediate members
- confidence: sure

## All-one axis weights change how a mixed scalar vector resolves a role
- where: src/engine/fold/vec/axes.ts:55 (turnOf)
- scenario: With lanes off, give three equal-weight alternatives headings of 0, 240 and 120 degrees in one role on `vec([mul(), angle()])`, keeping the multiplier at 1. The vector has numeric op `own`, so `turnOf` returns 0 and the running lerp resolves the heading to -120 degrees. Adding axis weights `[1, 1]` switches to the circular mean and gives 0 degrees. Full axis weights should give the same result as omitted weights.
- evidence: read
- severity: medium
- size: function
- cause: role angle detection ignores member turn metadata
- confidence: sure

## Packing a four-number ink contribution into a vector gives it zero coverage
- where: src/engine/fold/vec/vecwide.ts:36 (cut)
- scenario: Fold a scalar followed by an authored four-number OKLab color with positive coverage into `vec([sum(), ink()])`. The trailing member is padded to its five-number rest width before ink sees it. Ink interprets the fifth zero as coverage and the authored coverage as chroma. The same contribution folded into an ink channel alone retains its coverage.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts
- size: design
- cause: rest padding erases the member's input representation
- confidence: sure

## A width mismatch in one member disables another member's motion space
- where: src/engine/fold/vec/memberspace.ts:27 (spaceOfMembers)
- scenario: Tween on `vec([quat(), ink()])` using packed nine-number endpoints with distinct unit quaternions. Ink reports a four-axis hue space but has five rest axes, so the composite space is dropped. The quaternion is interpolated as four straight numbers and its midpoint is off the unit sphere.
- evidence: read
- severity: medium
- size: design
- cause: a member space width mismatch discards the whole composite space
- confidence: sure

## Composite motions can land before their combined distance reaches the length threshold
- where: src/engine/fold/vec/memberspace.ts:55 (spaceOfMembers)
- scenario: On `vec([sum(), quat(), sum()])`, start a spring with zero velocity, both scalar positions 0.08 units from their targets, and the quaternion already at its target. With `settle: 0.1` and `settleBy: 'length'`, the two straight runs each snap on the first sample because 0.08 is below 0.1. The combined distance is about 0.113, above the documented threshold over every axis.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/closed.ts, src/values/motion/laws/spaces.ts
- size: design
- cause: each stretch applies the full length threshold independently
- confidence: sure

## Empty members can hide a quaternion from wide-vector folding
- where: src/engine/fold/vec/members.ts:27 (isWide)
- scenario: Construct `vec([quat(), vec(0, sum()), vec(0, sum()), vec(0, sum())])` and cue a voice with four axis weights of 1. The vector has four members and four axes, so the width predicate reports false even though its quaternion spans all four axes. The axis fold calls `axisAt` as though the channel held scalar members, gets undefined, and throws on the first axis.
- evidence: read
- severity: low
- size: line
- cause: member count used as a proxy for member width
- confidence: sure

## An infinite dynamic width hangs vector construction
- where: src/engine/fold/vec/vec.ts:34 (vecOf)
- scenario: Pass a dynamic number computed as `10 / 0` to `vec(n, sum())`. The constructor enters the unbounded allocation loop in `doubles` before it can reach any array-length validation. It should reject a non-finite width.
- evidence: read
- severity: low
- size: line
- cause: missing width validation before allocation
- confidence: sure

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts
src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 11 findings, files read: 5 -->
