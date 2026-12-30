## A single role member bypasses the replacing color channel’s width check
- where: src/engine/fold/roles/role.ts:144 (foldRole)
- scenario: In a mix with a number-array field backed by `color(last())`, have a function patch return a folded `ink()` pose from another mix. That pose has five numbers. With one active member in a named role above the on threshold, the role puts all five numbers in the replacing color field. The general non-role fold rejects the same patch output, and the role itself rejects it once a second writer makes it call the replacement channel’s lerp.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts
- size: line
- cause: role gathering skips replacement width validation
- confidence: sure

## A role skips a customized vector lerp when the vector contains an ordered color
- where: src/engine/fold/roles/first.ts:35 (roleTravelOf)
- scenario: Build a vector with a sum position and an ordered color, then override the vector channel’s lerp to ease the position while keeping the color interpolation. Put two patches with different positions in one role and probe at equal weights. The role always linearly interpolates the position through the sum member’s lerp. The vector channel’s lerp is never called, even though the Channel contract assigns interpolation in a role to that callback.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/first.ts, src/engine/fold/vec/members.ts
- size: function
- cause: packed role travel bypasses the vector’s active lerp without a stock arithmetic check
- confidence: sure

## Files read

src/engine/fold/roles/first.ts
src/engine/fold/roles/layerfold.ts
src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 2 findings, files read: 6 -->
