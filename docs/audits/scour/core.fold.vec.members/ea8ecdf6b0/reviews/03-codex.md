## A role member with zero axis weights can change how the other members blend
- where: src/engine/fold/vec/axes.ts:144 (markAxial)
- scenario: Give a two-axis vec a custom lerp that steps between alternatives. Cue two voices of one role at weight 0.5 each, with different vec values and no axis weights. Add a third voice in the same role that writes that vec with axes [0, 0]. Although the third voice takes nothing on either axis, markAxial switches the slot to resolveMembers, so the first two values are averaged through the scalar channels instead of going through the vec's step lerp. The two contributing voices should blend as they did before.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts
- size: function
- cause: axial mode selected before checking whether the writer contributes to the slot
- confidence: sure

## Reading a packed ink tween from another tween's easing can overwrite the outer sample
- where: src/engine/fold/vec/memberspace.ts:90 (spaceOfMembers)
- scenario: Play two tweens on separate mixes that share the same vec([ink(), sum()]) channel, with distinct packed ink stops and distinct easings. Give the outer tween a custom easing that reads the inner tween at 25 ms and returns u. Read the outer tween at its midpoint with motion.read, which samples the easing again for velocity. Those calls leave the shared easing memo on the inner tween. The ink solver writes the outer color and velocity, then calls left again, reentering the inner tween. Both composite solves have the same xs and vs, so the inner tween overwrites the scratch arrays before the outer solve copies them into its result. Each read should return its own tween's sample.
- evidence: read
- severity: medium
- size: function
- cause: shared output scratch across reentrant member solves
- confidence: sure

## Length-settled drift can suppress a packed affine that is rotating above the threshold
- where: src/engine/fold/vec/memberspace.ts:262 (spaceOfMembers release)
- scenario: Start a zero-stiffness, zero-damping spring on vec([affine(), quat()]) with settleBy 'length' and settle 0.1. Use a quarter-scale affine matrix [0.25, 0, 0, 0.25, 0, 0] with velocity [0, 0.05, -0.05, 0, 0, 0], and an identity quaternion with zero velocity. The affine solver's angular speed is 0.2 rad/s, but the composite release counts the affine's raw matrix velocity length of about 0.071 and zeros the whole velocity. Length settling should count the angular speed in the affine's solve coordinates and keep the drift moving.
- evidence: read
- severity: medium
- fix: src/values/geometry/affine.ts, src/values/geometry/parts.ts
- size: function
- cause: affine launch rates fall back to raw matrix derivatives
- confidence: sure

## Files read
src/engine/fold/vec/axes.ts
src/engine/fold/vec/member-value.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts
<!-- done: 3 findings, files read: 4 -->
