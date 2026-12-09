## A role on a rest-less vector with a heading throws when probed
- where: src/engine/fold/vec/axes.ts:174 (resolve)
- scenario: Put `vec([angle({ turn: 360 }), last<number>()])` in a kit and cue a role writing `[350, 1]`. The heading sends the slot through the circular resolver, which reads `.length` from the absent vector rest. The wide form `vec([angle({ turn: 360 }), vec(2, last<number>())])` also throws in `resolveMembers`. Both should resolve the role and apply the normal replacement band for the rest-less channel.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/roles.ts
- size: function
- cause: circular resolution assumes a rest and routes its result through weighted contribution folding
- confidence: sure

## Nesting a heading in a vector changes the role's circular mean
- where: src/engine/fold/vec/axes.ts:252 (resolveMembers)
- scenario: In one role with lanes off, cue equally weighted alternatives `[120, 0]`, `[240, 0]`, and `[0, 0]` on `vec([vec(1, angle({ turn: 360 })), sum()])`. Recursive turn metadata selects the circular resolver, but the one-axis inner vector has `m.turn = 0`, so it successively lerps to 120°. The equivalent flat vector returns 0° by the circular mean's cancellation rule.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/rolefold.ts
- size: design
- cause: member resolver recognizes only immediate scalar angles
- confidence: sure

## An ink member loses hue-space motion when packed into a vector
- where: src/engine/fold/vec/memberspace.ts:37 (spaceOfMembers)
- scenario: Tween `vec([sum(), ink()])` between two packed opaque ink values of equal lightness and chroma and opposite hues, keeping the scalar fixed. The member has five stored axes and reports a four-axis hue space, so the composite drops it and the midpoint goes through gray. The vector's motion contract says it moves a member in its own space, which for ink takes the hue around the wheel.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/spaces.ts
- size: design
- cause: packed member width is treated as its solve-space width
- confidence: sure

## Length settling checks rotations and straight axes against separate tolerances
- where: src/engine/fold/vec/memberspace.ts:105 (spaceOfMembers solve)
- scenario: Start a spring on `vec([sum(), quat()])` with `settleBy: 'length'`, `settle: 0.1`, and zero velocity. Put the scalar 0.08 units from its target and the quaternion 0.08 radians from its target. Both solves accept their own distance and snap at the first sample, though the combined displacement in the solve coordinates is about 0.113. The documented length threshold covers every axis.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/spaces.ts, src/values/geometry/sphere.ts, src/values/geometry/affine.ts, src/values/color/lch.ts
- size: design
- cause: structured spaces snap independently and expose only a landed flag
- confidence: sure

## A rest-less tuple member is treated as one scalar
- where: src/engine/fold/vec/members.ts:28 (arrayMember)
- scenario: Build `vec([last<[number, number]>(), sum()])` and call `merge([1, 2, 3], [4, 5, 6])`. The result is typed as a three-number tuple, but `last` has no rest and no recorded width. The vector feeds it scalars and returns `[4, 7]`. It should return `[4, 5, 9]` or require an explicit width for a rest-less array member.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vec.ts, src/engine/fold/channels.ts
- size: design
- cause: the constructor accepts tuple channels whose array shape and width cannot be recovered at runtime
- confidence: sure

## A compact ink contribution consumes the scalar that follows it
- where: src/engine/fold/vec/vecwide.ts:168 (vecWide fold)
- scenario: Fold `[...oklab(0xff0000), 2]` at full weight into the rest of `vec([ink(), sum()])`. The same compact color works standalone and when ink is the trailing member. Here ink reads the scalar 2 as its fifth component, coverage, while the scalar axis receives its rest 0. The result should preserve the color's coverage of 1 and the scalar contribution of 2, or require an unambiguous packed input at the API boundary.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/member-value.ts, src/engine/fold/vec/axes.ts, src/engine/fold/roles/role.ts
- size: design
- cause: member slices use stored widths before resolving compact contribution widths
- confidence: sure

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts
src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 6 findings, files read: 5 -->
