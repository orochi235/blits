## Flat mixed-vector roles overwrite inputs when results overlap later members
- where: src/engine/fold/roles/rolefold.ts:229 (byMember)
- scenario: Call `role(vec([sum(), mul()]))` with two alternatives in the buffer `[2, 4, 10, 20]`, all four weights 0.5, and that same buffer as output at offset 2. The sum result 3 overwrites the first multiplier before it is read, so the multiplier is 11.5 instead of 15. The flat numeric path already supports this overlap.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: writes each member before reading the next
- confidence: sure

## Flat roles average nested headings differently from a mix
- where: src/engine/fold/roles/rolefold.ts:214 (byMember)
- scenario: Use `vec([vec([angle(), sum()]), sum()])` and three equally weighted alternatives whose headings are 0, 120, and 240 degrees, with all other axes zero. The flat role pairwise-lerps the nested vector and returns a heading of 0 for that order but 120 for the order 120, 240, 0. The mix recursively resolves the nested heading with the circular mean, which returns 0 in both orders.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: circular mean only checks immediate scalar angle members
- confidence: sure

## Layered angle alternatives change their mean when the layer underneath changes
- where: src/engine/fold/roles/layerfold.ts:126 (layered)
- scenario: With `layered(angle())`, put a 90-degree replace layer at weight 1 below two mix alternatives at 0 and 180 degrees, each at weight 0.5. The run averages the relative headings −90 and 90 to 0 and leaves the pose at 90. The documented role average of 0 and 180 is −90 and the run covers the whole axis, so the resulting pose should reach −90.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: circular cancellation fallback is evaluated relative to the underlayer
- confidence: sure

## An ordered color member makes a sibling channel lose its method receiver
- where: src/engine/fold/roles/first.ts:49 (roleTravelOf)
- scenario: Use a `vec` containing `color(overlay())` and a custom two-number channel whose `lerp` uses its own `this.merge` and `this.scale` methods. With lanes off, cue two positive-weight alternatives in the same role, both writing the full vector. The second alternative throws when the custom lerp accesses `this`. The same custom member interpolates normally through the vector's own lerp.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: member lerp is detached from its channel
- confidence: sure

## A nested probe can make the outer role fold skip a later voice
- where: src/engine/fold/roles/roles.ts:93 (foldRoles)
- scenario: Use lanes with the unregistered sum `{ ...sum() }`, as in the sharing tests. Cue a role patch that returns 2 and probes subject B while reading A. Cue an ordinary patch after it that returns 4 for both subjects and calls `setting.keep` only for B. The ordinary voice initially shares one record, so A's linked chain omits it. The nested read of B makes the voice stateful and removes it from the sharing list. The outer fold follows A's old chain and misses 4 on that read, returning 2 instead of 6. The general path without roles relinks when a nested read changes the version.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: gathering advances through a stale chain after a read changes the mix version
- confidence: likely

## Files read

src/engine/fold/roles/first.ts
src/engine/fold/roles/layerfold.ts
src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 5 findings, files read: 6 -->
