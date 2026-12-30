## Packing a custom rest-less array channel calls its arithmetic with numbers
- where: src/engine/fold/vec/members.ts:33 (arrayMember)
- scenario: Define a custom `Channel<number[]>` with no rest, with `merge(a, b) { return a.concat(b); }` and a midpoint-step `lerp`. The public `vec([custom, sum()])` overload accepts it. Calling the result's `merge([1, 2, 3], [4, 5, 6])` passes `1` and `4` to the custom merge and throws. The packed channel needs a declared member width or a type that excludes members whose width cannot be known.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vec.ts, src/types/channel.ts
- size: design
- cause: an unknown stored width defaults to a scalar
- confidence: sure

## A role keeps using a packed ordered color's old interpolation after its channel is customized
- where: src/engine/fold/vec/members.ts:85 (remember)
- scenario: Construct `vec([color(overlay({ layers: 2 })), sum()])`, keeping the color channel in a variable, then set that channel's `lerp` to a midpoint step before creating the mix. Cue two members of one role with different packed colors at equal weights. The vector role still blends the colors through the ordered mode's original travel instead of taking the new step. A standalone role on that same color channel detects the changed lerp, and ordinary vector interpolation uses the new callback too.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/first.ts, src/engine/fold/roles/rolefold.ts, src/engine/fold/vec/axes.ts
- size: function
- cause: role travel cached before the member callback changes
- confidence: sure

## A packed affine drift can discard rotation above the length threshold
- where: src/engine/fold/vec/memberspace.ts:265 (spaceOfMembers release)
- scenario: On `vec([affine(), quat()])`, start a spring with zero stiffness and damping, `settleBy: 'length'` and `settle: 0.1`. Give its affine matrix a uniform scale of 0.25 and velocity `[0, 0.05, -0.05, 0, 0, 0]`, with the quaternion stationary. The affine solver's angular rate is 0.2 radians per second, so the transform should turn. The composite release uses the matrix entries' speed of about 0.071 and zeros the whole velocity before the solver sees it.
- evidence: read
- severity: medium
- fix: src/values/geometry/affine.ts, src/values/geometry/parts.ts
- size: function
- cause: matrix entry rates substituted for affine solve rates
- confidence: sure

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/member-value.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts

<!-- done: 3 findings, files read: 4 -->
