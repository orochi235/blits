## A rest-less array replacement can silently lose its components inside a vec
- where: src/engine/fold/vec/vec.ts:172 (vec)
- scenario: Construct `vec([last<number[]>(), sum()])` and merge [1, 2, 3] with [4, 5, 6], intending a two-number replacement followed by a sum. The overload admits this as a flat number[] channel. The replacement has no stored width and is classified as a scalar, so the result is [4, 7] instead of [4, 5, 9]. The constructor needs to refuse the bare array replacement and direct callers to the documented explicit-width `vec(2, last<number>())` form.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/members.ts
- size: design
- cause: the replacement guard excludes tuples but admits widthless arrays
- confidence: sure

## A heading makes roles skip a custom replacement interpolator
- where: src/engine/fold/vec/axes.ts:221 (resolveMembers)
- scenario: Compose `last<number>({ lerp: (a, b, u) => a + (b - a) * u })` with an angle and cue equal-weight alternatives with replacement values 10 and 20 in the same role. The role outputs 20 on that member because it is rest-less. Replacing the sibling angle with a sum instead lets the role run the documented interpolator and output 15.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: heaviest-member selection tests for no rest instead of stock replacement semantics
- confidence: sure

## A vec drops its members' custom rest equality
- where: src/engine/fold/vec/members.ts:88 (restsIn)
- scenario: Give a numeric channel rest 0 and an equals method that treats values within 0.01 of rest as neutral. A contribution of 0.005 reports at rest on that channel alone. Use the channel as a vec member and the identical contribution reports active because the vector compares the member with the fixed 1e-9 tolerance. A rest-based fade can therefore keep waiting after the member reaches its declared rest.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts, src/engine/fold/vec/vec.ts
- size: function
- cause: vector rest comparison bypasses the member equality callback
- confidence: sure

## A mixed translation and rotation drift can stop despite exceeding its length threshold
- where: src/engine/fold/vec/memberspace.ts:198 (spaceOfMembers release velocity)
- scenario: Use a zero-stiffness, zero-damping spring on `vec([sum(), quat()])` from [0, 0, 0, 0, 1] with velocity [0.08, 0.04, 0, 0, 0], settle 0.1 and settleBy 'length'. The solve coordinates start at linear speed 0.08 and angular speed 0.08, with joint speed about 0.113. The composite release zeros the straight velocity independently, and the sphere placement independently zeros its angular velocity, so the drift stays at its starting point. The joint threshold should retain the release velocity.
- evidence: read
- severity: medium
- fix: src/values/geometry/sphere.ts, src/values/motion/laws/spaces.ts
- size: design
- cause: release dead zones run per space before the joint length is measured
- confidence: sure

## A wide vec can keep using a member's old lerp after it is customized
- where: src/engine/fold/vec/vecwide.ts:104 (lerpTo)
- scenario: Create `const part = vec(2, sum()); const whole = vec([part, sum()]);` and replace `part.lerp` with an interpolator that steps at the halfway point. Then `whole.lerp([0, 0, 0], [4, 8, 2], 0.25)` gives [1, 2, 0.5] instead of [0, 0, 0.5]. The vector caches the original in-place interpolator even though the stock in-place lookup checks for replacement callbacks. Customizing a channel's lerp by assignment is exercised in test/engine/lanes/fill-edges.test.ts.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the in-place lerp cache outlives the callbacks it was validated against
- confidence: sure

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/member-value.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts
src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 5 findings, files read: 6 -->
