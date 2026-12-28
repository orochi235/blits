## Axis weights bypass the full-width check for wide vectors
- where: src/engine/fold/vec/axes.ts:96 (foldMembersApart)
- scenario: A number[] contribution to vec([quat(), sum()]) initially contains four valid quaternion components while a producer is still missing the trailing position. Without axes, vecWide.fold refuses it as shorter than five components. Giving the voice axes [1, 1, 1, 1, 1] accepts the same contribution and folds an invented zero position. If the missing components belong to a zero-weight member, that member's width is never checked either.
- evidence: read
- severity: low
- fix: src/engine/fold/vec/axes.ts
- size: line
- cause: width checked only while reading active array members
- confidence: sure

## A rest-free custom tuple member is called with a scalar
- where: src/engine/fold/vec/members.ts:31 (arrayMember)
- scenario: Define a Channel<[number, number]> for replacement-like interpolation with merge(a, b) returning b and lerp interpolating each entry, omitting rest as Channel permits. vec([pair, sum()]) declares a three-number value. Its lerp on [2, 4, 10] and [4, 8, 20] invokes the pair lerp on the scalar 2 and 4, then puts the position in slot 1. There is no public stored-width declaration for this custom member, and the type guard for branded last() misses it.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vec.ts, src/types/channel.ts
- size: design
- cause: stored width erased for unbranded rest-free arrays
- confidence: sure

## Adding an angle to a vector role disables a replacement member's custom interpolation
- where: src/engine/fold/vec/axes.ts:221 (resolveMembers)
- scenario: Use vec([angle(), last<number>({ lerp: (a, b, u) => a + (b - a) * u })]) in a role with equally weighted contributions [350, 10] and [10, 30]. The heading routes the role through resolveMembers. It picks the later value 30 for the second member instead of interpolating to 20. With sum() in place of angle(), the general role path calls the member's lerp and gives 20.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts
- size: line
- cause: every rest-free member treated as a stepping last()
- confidence: sure

## Drift release applies length settling separately to hue and straight members
- where: src/engine/fold/vec/memberspace.ts:198 (release)
- scenario: Cue a spring on vec([sum(), ink()]) with stiffness and damping both zero, settle 0.1, and settleBy 'length'. Release at an opaque packed ink value with straight speed 0.08 and ink lightness speed 0.08, with all other velocity components zero. The combined speed in solve coordinates is about 0.113, so the motion should retain both velocities. The release code zeros both because each member's group is below 0.1 on its own.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/spaces.ts, src/values/color/lch.ts
- size: design
- cause: independent release thresholds for a joint length
- confidence: sure

## A vector's rest comparison ignores a member's custom equality
- where: src/engine/fold/vec/members.ts:88 (restsIn)
- scenario: A scalar channel with rest 0 and equals(a, b) comparing their rounded values reports a contribution of 0.2 at rest when used directly. Wrap the same channel in vec(1, axis), contribute [0.2], and the mix reports it active. restsIn applies its fixed tolerance without calling the member's equals.
- evidence: read
- severity: low
- fix: src/engine/fold/vec/vec.ts, src/engine/fold/vec/vecwide.ts
- size: function
- cause: member equality bypassed
- confidence: sure

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/member-value.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts
src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 5 findings, files read: 6 -->
