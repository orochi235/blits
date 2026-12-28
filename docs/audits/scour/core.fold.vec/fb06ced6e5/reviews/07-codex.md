## Axis weights let compact ink consume the next vector member
- where: src/engine/fold/vec/axes.ts:96 (foldMembersApart)
- scenario: Use the compact-ink input from the vec-members test, `[...oklab(0xff0000), 2]` for `vec([ink(), sum()])`. On a mix with lanes disabled, add cue weights `axes: { v: [1, 1, 1, 1, 1, 1] }`. The ink reads all five input numbers, including the scalar's 2 as its coverage, and the scalar falls back to 0. The same input without axis weights throws for its missing sixth stored axis.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: per-member reads check their own end but the axial fold never checks full vector width
- confidence: sure

## A rest-less array replacement is treated as a single scalar member
- where: src/engine/fold/vec/vec.ts:172 (vec overload)
- scenario: Use the documented array replacement `last<number[]>()` as a member of `vec([last<number[]>(), sum()])`, passing `[10, 20, 3]` to its merge as a two-coordinate replacement plus a scalar. The overload accepts it, but the replacement has no stored width and is classified as a scalar. The result from merging with `[1, 2, 4]` is `[10, 22]`, losing a coordinate and adding the wrong numbers. The existing tuple restriction should also refuse this array replacement and direct callers to `vec(2, last<number>())` for the member.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the overload rejects widthless tuple replacements but explicitly permits widthless array replacements
- confidence: sure

## A heading makes a role skip its replacing ink's hue interpolation
- where: src/engine/fold/vec/axes.ts:221 (resolveMembers)
- scenario: With lanes disabled, cue two full-weight alternatives in one role on `vec([angle(), ink(last())])`, with headings 350 and 10 and red and blue values from `oklab()`. The role takes the circular heading as intended but picks the later blue value outright. Replacing ink has a documented hue lerp, so the color should interpolate halfway, as it does in the same role with `sum()` in place of the heading.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: lack of rest is used as a proxy for stock last arithmetic
- confidence: sure

## Repeated vectors keep using a replaced scale callback
- where: src/engine/fold/vec/vec.ts:47 (vecOf)
- scenario: Follow the channels test's pattern of customizing a scalar after passing it to `vec(2, axis)`, but replace `sum()`'s scale with `(v, w) => v * w * w`. A weight of 0.5 on `[8, 4]` produces `[4, 2]` in the ordinary fold. Giving the same cue `axes: { v: [1, 1] }` produces `[2, 1]` through the current callback, though those axis weights leave the voice weight unchanged.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: repeated vectors capture scale while axial folds read the live channel
- confidence: sure

## A wide vector keeps using a member's old lerp
- where: src/engine/fold/vec/vecwide.ts:104 (lerpTo)
- scenario: Build `vec([vec(2, sum()), sum()])` with the inner vector kept in a variable, then replace the inner vector's lerp with a step that keeps the first value until the endpoint. Interpolating the outer vector between `[0, 0, 0]` and `[10, 20, 30]` at 0.5 yields `[5, 10, 15]` instead of `[0, 0, 15]`. The callback customization pattern is covered for scalar members in the channels tests.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the cached in-place lerp bypasses the check that its public callback is still current
- confidence: sure

## A packed custom fold receives an accumulator its copier did not initialize
- where: src/engine/fold/vec/vecwide.ts:173 (vecWide fold)
- scenario: Use the vector channel from the channels test whose `copy` sets up a WeakMap entry and whose `fold` reads that entry by accumulator identity. Nest it in `vec([channel, sum()])` and probe a voice writing three numbers with lanes disabled. The inner callback receives a scratch slice with no entry, so the first coordinate becomes NaN from finite inputs. The same member also receives an uninitialized slice on the axis-weighted path.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts
- size: design
- cause: member fold accumulators are sliced without calling the member's copier
- confidence: sure

## A mixed rotation drift stops below-threshold parts even when their joint speed exceeds settle
- where: src/engine/fold/vec/memberspace.ts:211 (spaceOfMembers release)
- scenario: Start a spring on `vec([sum(), quat()])` at the identity, with stiffness and damping 0, `settleBy: 'length'`, settle 0.1, and velocity `[0.08, 0.04, 0, 0, 0]`. The straight speed is 0.08 and the rotation vector speed is 0.08 radians per second, for a joint speed over 0.1. Release zeroes the straight speed by itself, and the sphere solver independently zeroes the rotation speed, so the vector stays still instead of drifting.
- evidence: read
- severity: medium
- fix: src/values/geometry/sphere.ts
- size: design
- cause: drift release thresholds each space separately even in joint length mode
- confidence: sure

## A vector's stock last member can lose to a lighter role alternative
- where: src/engine/fold/vec/vec.ts:222 (vecNarrow lerpTo)
- scenario: With lanes disabled, cue three alternatives in one role on an optional field with channel `vec([sum(), last<number>()])`. Give them values `[0, 1]`, `[0, 2]`, and `[0, 3]` and weights 0.2, 0.3, and 0.4 in cue order. The second alternative replaces the first when its share is 0.3/0.5, but the third loses at 0.4/0.9. The replacement coordinate reads 2 despite 3 being the heaviest. Using `angle()` for the unrelated first member switches to the per-member resolver and correctly returns 3.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts, src/engine/fold/vec/axes.ts
- size: function
- cause: the ordinary vector role uses pairwise lerp for stock last members
- confidence: sure

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/member-value.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts
src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 8 findings, files read: 6 -->
