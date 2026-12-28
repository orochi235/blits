## A heading in a vector makes a custom replacement member's role interpolation disappear
- where: src/engine/fold/vec/axes.ts:221 (resolveMembers)
- scenario: Build `vec([angle(), last<number>({ lerp: (a, b, u) => a + (b - a) * u })])` and cue two full-weight contributions in the same role, `[350, 10]` and `[10, 30]`. The heading makes the role resolve by member. The second component becomes 30 because the custom replacement has no rest, even though its supplied role interpolation gives 20. A standalone channel made with the same custom replacement calls its lerp.
- evidence: read
- severity: medium
- size: function
- cause: rest presence used to identify stock replacements
- confidence: sure

## A wide vector accepts a short contribution on the axis-weighted path
- where: src/engine/fold/vec/axes.ts:103 (foldMembersApart)
- scenario: Use the compact ink contribution from the vec-members regression test, `[...oklab(0xff0000), 2]` for `vec([ink(), sum()])`. Add six unit axis weights to that cue. The normal fold refuses the five-number contribution, but the weighted fold accepts it, reading the intended sum as ink's fifth component and substituting zero for the sum. Six unit weights should preserve the packed-width check and the behavior of the unweighted path.
- evidence: read
- severity: medium
- size: line
- cause: missing full vector width check before folding members
- confidence: sure

## A rest-less custom tuple member silently becomes a scalar
- where: src/engine/fold/vec/members.ts:31 (arrayMember)
- scenario: Declare a custom `Channel<[number, number]>` with no rest and a component-wise merge, then build `vec([pair, sum()])`. The result is typed as three numbers, yet merging `[1, 2, 3]` and `[4, 5, 6]` passes 1 and 4 to the pair merge and treats the second component as the sum. The constructor needs a stored width for the member or should reject this declaration at the type boundary.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vec.ts
- size: design
- cause: tuple width exists in the type only
- confidence: sure

## A vector drops a member's custom test for being at rest
- where: src/engine/fold/vec/members.ts:107 (restsIn)
- scenario: Give a custom sum channel a rest comparator that treats values within 0.01 of zero as resting. A contribution of 0.005 is at rest when the channel stands alone. In `vec([customSum, sum()])` the equivalent contribution `[0.005, 0]` keeps the pose out of rest because the vector compares the member's coordinates with a hard-coded tolerance.
- evidence: read
- severity: medium
- size: function
- cause: member equality callback bypassed
- confidence: sure

## Length-settled drift discards translation before checking its speed together with rotation
- where: src/engine/fold/vec/memberspace.ts:208 (spaceOfMembers)
- scenario: Release a zero-stiffness, zero-damping spring on `vec([sum(), quat()])` with `settleBy: 'length'` and settle 0.1. Give it linear speed 0.08 and quaternion velocity corresponding to speed 0.08 in the sphere solver's coordinates. The combined speed is about 0.113, so the drift should move. Release filtering zeroes the straight velocity by itself. The joint solve then sees only 0.08 and settles the entire vector immediately.
- evidence: read
- severity: medium
- size: design
- cause: release and solve use different velocity norms
- confidence: sure

## A vector role can spend several ordered color layers on one role
- where: src/engine/fold/vec/vecwide.ts:185 (vecWide)
- scenario: Use `vec([color(overlay({ layers: 2 })), sum()])` and cue a role member carrying a full-width two-layer stack obtained from another mix, followed by a normal ungrouped overlay contribution. The vector has no role travel of its own, so a plain role keeps both source layers and the later overlay has no room. Adding all-one axis weights to the role takes the per-member path, which collapses the source stack to one color and leaves room for the later overlay, as the ordered blend contract requires.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts, src/engine/fold/roles/role.ts
- size: design
- cause: composite role bypasses ordered member travel
- confidence: sure

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/member-value.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts
src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 6 findings, files read: 6 -->
