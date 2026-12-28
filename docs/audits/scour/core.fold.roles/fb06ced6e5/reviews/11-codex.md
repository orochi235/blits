## An ordered color member makes a sibling array channel lose its method receiver
- where: src/engine/fold/roles/first.ts:48 (roleTravelOf)
- scenario: In a vector containing an ordered color and a custom array channel whose lerp reads this.rest, cue two alternatives in one role. The ordered travel path extracts the sibling's lerp and invokes it with no receiver, so this.rest throws. Ordinary vector interpolation calls the same method on its channel.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/first.ts
- size: line
- cause: detached channel method
- confidence: sure

## A mix run of opposite angles can change its target when a lower layer is added
- where: src/engine/fold/roles/layerfold.ts:126 (layered)
- scenario: With a 360-degree angle, put equal full-weight mix alternatives at 90 and 270 degrees over an add layer of 180 degrees. The role mean of the alternatives is 0 degrees, which this fully covering run should reach. The fold instead averages -90 and 90 relative to the lower layer, so its cancellation rule returns a zero offset and leaves the output at 180.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/layerfold.ts
- size: function
- cause: circular cancellation uses the lower layer as its reference
- confidence: sure

## A vector's stock last member can lose to lighter alternatives
- where: src/engine/fold/roles/role.ts:172 (foldRole)
- scenario: Cue three constant alternatives in one role on vec(2, last<number>()), with respective values [1, 1], [2, 2], [3, 3] and weights 0.2, 0.3, 0.4. The step lerp first picks [2, 2], then compares 0.4 against the accumulated 0.5 and keeps [2, 2]. The stock last members should pick the heaviest writer, [3, 3].
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts
- size: function
- cause: heaviest-writer dispatch checks only the enclosing channel kind
- confidence: sure

## Flat mixed-vector roles overwrite inputs before later members can read them
- where: src/engine/fold/roles/rolefold.ts:230 (byMember)
- scenario: Call role(vec([sum(), mul()])) with two alternatives in a Float64Array of [2, 4, 10, 20], weights [0.5, 0.5, 0.5, 0.5], and that same array as output at offset 2. The sum writes 3 over the first multiplier before it is read, so the multiplier result becomes 11.5 instead of 15. The homogeneous vector path supports the same overlapping call by deferring writes.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/rolefold.ts
- size: function
- cause: output written before all member inputs are consumed
- confidence: sure

## Flat roles use sequential interpolation for angles inside a nested vector
- where: src/engine/fold/roles/rolefold.ts:216 (byMember)
- scenario: With vec([vec([angle({ turn: 360 }), sum()]), mul()]), fold three full-weight alternatives with headings 120, 240 and 0 and fixed straight axes. The flat role lerps the inner vector as a unit and produces a 120-degree heading. The mix's general role path resolves the nested heading by circular mean, which cancels to 0.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/rolefold.ts
- size: function
- cause: circular averaging only recognizes direct scalar members
- confidence: sure

## A dry zero-weight read leaves an ungrouped voice's band on in a role mix
- where: src/engine/fold/roles/roles.ts:99 (foldRoles)
- scenario: With another voice in a role, probe an ungrouped stock last voice at weight 0.7 using a band with on 0.6 and off 0.4. At the same mix time, change its weight signal to 0 and call atRest, then set it to 0.5 and probe. The dry read can return null with this.w at zero while preserving the published held.weight of 0.7. The band remains on and admits the voice at 0.5, though a read at zero should have switched it off.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/fold/fold.ts
- size: function
- cause: band reset reads published weight instead of current read weight
- confidence: sure

## A role can overwrite one channel's lerp result while resolving another channel
- where: src/engine/fold/roles/role.ts:182 (foldRole)
- scenario: Use one last({ lerp }) channel for two optional object fields, with a lerp that fills and returns a reusable plain object. Two equal-weight alternatives interpolate the first field to { n: 5 } and the second to { n: 15 }. The role stores both references and applies them only after resolving both fields, so both fields read { n: 15 }. The first field should retain its own interpolation result.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts
- size: function
- cause: borrowed lerp result retained across channel callbacks
- confidence: sure

## A role rejects short scalar vectors that the same mix normally fills from rest
- where: src/engine/fold/roles/role.ts:144 (foldRole)
- scenario: In a general-path mix with a dynamic numeric width n of 3 and vec(n, sum()), a patch returning [4, 5] typechecks as number[] and folds to [4, 5, 0]. Cue the same patch as a singleton role and its probe throws a stored-width error. The narrow vector's ordinary fold and lerp fill trailing axes from rest, and no interpolation is needed for this singleton role.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts
- size: function
- cause: wide-vector width rule applied to narrow vectors
- confidence: sure

## Files read

src/engine/fold/roles/first.ts
src/engine/fold/roles/layerfold.ts
src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 8 findings, files read: 6 -->
