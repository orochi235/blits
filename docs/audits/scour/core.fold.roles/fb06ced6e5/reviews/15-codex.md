## Nested calls to the same flat role fold can overwrite axes already computed by the outer call
- where: src/engine/fold/roles/rolefold.ts:187 (byMember)
- scenario: Build a role from a packed vec with a sum axis followed by an array member with a custom fold. Have that member's fold call the same RoleFold once, guarded against recursion, to read an alternate set of contributions into a separate output buffer. The inner call writes the shared results and totals for the first axis. The outer call resumes at the array member and publishes the inner first-axis value and taken weight alongside its own array member.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/rolefold.ts
- size: function
- cause: results and totals shared across reentrant calls
- confidence: sure

## Packing an ordered color freezes its role interpolation before the mix is made
- where: src/engine/fold/roles/first.ts:37 (roleTravelOf)
- scenario: Create an ordered tint, pack it with a sum axis using vec, then replace tint.lerp with an interpolation that squares u before constructing a CPU mix. This follows the pattern of the changed nested lerp test in test/engine/fold/vec-members.test.ts and the custom ordered tint test in test/values/color/stacked-modes.test.ts. Two equal-weight packed role members still crossfade the tint at u = 0.5 instead of the requested 0.25. The packed role uses the stock travel saved when vec was built, even though a direct ordered role built after the change honors the custom lerp.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/members.ts, src/engine/fold/vec/axes.ts, src/engine/fold/roles/rolefold.ts
- size: design
- cause: packed member metadata retains an obsolete travel callback
- confidence: sure

## A lone role member bypasses the replacing color format check
- where: src/engine/fold/roles/role.ts:145 (foldRole)
- scenario: Feed the five-number tint from an ink() mix probe into a number[] tint on a color(last()) mix, using a single patch at full weight with lanes disabled. An ordinary cue refuses the incompatible tint via checkReplacement. Giving the same cue a role silently publishes the five-number ink pose into the replacing color channel. A second positive-weight member would cause the replacing color lerp to reject the same value.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts
- size: line
- cause: role gathering skips the replacement format check
- confidence: sure

## Files read
src/engine/fold/roles/first.ts
src/engine/fold/roles/layerfold.ts
src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 3 findings, files read: 6 -->
