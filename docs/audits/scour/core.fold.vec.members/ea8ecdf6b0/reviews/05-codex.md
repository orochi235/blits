## An axis-weighted voice can change a role channel it does not contribute to
- where: src/engine/fold/vec/axes.ts:138 (markAxial)
- scenario: Give a two-axis sum vector a custom step lerp that holds the first value until the end. Two equal-weight voices in a role write [0, 0] and [10, 10], so the role holds [0, 0]. Add a third voice in the same role whose patch declares that channel in writes and sets its axes, but whose sample for this subject writes only a different channel. The vector becomes [5, 5] because the third voice marks the slot axial and switches its other writers from the vector's lerp to the individual sum lerps, even though it contributes no vector value.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts
- size: function
- cause: axial dispatch uses declared axes without checking the sample
- confidence: sure

## A nested heading makes role resolution discard the nested vector's custom lerp
- where: src/engine/fold/vec/axes.ts:198 (resolveMembers)
- scenario: Nest vec([sum(), angle()]) inside a wider vector and set the nested vector's lerp to hold its first position until u reaches 1 while still interpolating the heading. Cue two equal-weight role alternatives at positions 0 and 10 with the same heading. The resolved position is 5 instead of 0. Discovering the heading forces the role to recurse into all the nested members, so even the position uses the stock sum lerp instead of the nested channel's current lerp.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/rolefold.ts
- size: design
- cause: circular resolution replaces the enclosing interpolation for every axis
- confidence: sure

## Reading a packed ink tween can return another tween's color
- where: src/engine/fold/vec/memberspace.ts:90 (spaceOfMembers)
- scenario: Reuse one vec([sum(), ink()]) channel in two mixes. Give the first tween a custom easing that returns u and reads the second tween at a fixed mid-stretch time, with a different color and linear easing. Call the first tween's read(subject, 50) halfway through a 100 ms stretch. Velocity sampling calls the easing again and the nested tween replaces the easing memo. After writing the first ink result, solveLch calls left again, misses that memo, and invokes the nested read again. That read overwrites the shared member scratch before the outer solve copies it, so the first tween can return the second tween's color.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: member output scratch is shared by reentrant solves of the same space
- confidence: sure

## A packed affine drift can discard angular motion above its length threshold
- where: src/engine/fold/vec/memberspace.ts:264 (release)
- scenario: Put affine() and quat() in one vec and release an undamped zero-stiffness spring with settleBy: 'length' and settle: 0.1. Start the affine at scale 0.1 on both axes with a 0.2 rad/s rotation and keep the quaternion stationary. The affine matrix derivative is [0, 0.02, -0.02, 0, 0, 0], whose length is about 0.028. Release zeros the whole velocity, even though the affine solver's rotation coordinate has speed 0.2 and should keep moving.
- evidence: read
- severity: medium
- fix: src/values/geometry/affine.ts, src/values/geometry/parts.ts
- size: function
- cause: structured members without releaseRates are measured in stored coordinates
- confidence: sure

## An undamped packed spring can report a finite landing bound when it can never land
- where: src/engine/fold/vec/memberspace.ts:229 (lands)
- scenario: Use vec([sum(), quat()]) with an undamped spring at stiffness 100 and mass 1, at rest initially, with a displacement of 0.08 on the sum and 0.08 radians on the quaternion. Set settleBy: 'length' and settle: 0.1. The joint distance and speed cannot both reach 0.1 in the same phase, so landed stays false. Each member individually starts within both thresholds, so lands takes the maximum of two zero bounds and landsIn returns 0 instead of Infinity.
- evidence: read
- severity: low
- fix: src/values/geometry/sphere.ts, src/values/motion/laws/spaces.ts
- size: design
- cause: landing estimates omit joint length across solver spaces
- confidence: sure

## A packed ordered color keeps its old role interpolation after its lerp is replaced
- where: src/engine/fold/vec/members.ts:85 (remember)
- scenario: Pack color(overlay({ layers: 2 })) beside a sum, then replace the color channel's lerp with a step function before constructing the mix. Cue two equal-weight alternatives in the same role using different valid stacks. The packed member still interpolates their colors even though its current lerp holds the first stack. The same replacement on the standalone ordered color disables stock role travel because orderedRole checks the live lerp.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/first.ts, src/engine/fold/vec/axes.ts, src/engine/fold/roles/rolefold.ts
- size: design
- cause: the member captures stock ordered travel when the vector is built
- confidence: sure

## Memberwise role interpolation can feed a channel its own reusable output buffer
- where: src/engine/fold/vec/axes.ts:232 (resolveMembers)
- scenario: Pack a two-number custom channel beside an angle. Its lerp builds its result in a reusable array that it clears before reading its inputs. Cue three equal-weight alternatives with that member set to [3, 6], [6, 9], and [9, 12]. The interpolation for the third alternative receives the buffer it is about to clear as its first operand, yielding [3, 4] instead of [6, 9]. The flat role() helper has the same accumulator alias, while ordinary vector interpolation copies each member result into its own packed output.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/rolefold.ts
- size: function
- cause: a borrowed lerp result is retained as the next accumulator
- confidence: sure

## Files read
src/engine/fold/vec/axes.ts
src/engine/fold/vec/member-value.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts

<!-- done: 7 findings, files read: 4 -->
