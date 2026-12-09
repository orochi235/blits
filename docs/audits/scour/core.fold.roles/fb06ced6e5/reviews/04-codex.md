## A role writing a vector with an angle and a rest-less member throws
- where: src/engine/fold/roles/role.ts:144 (foldRole)
- scenario: With lanes off, cue one full-weight role member writing [30, 2] to vec([angle(), last<number>()]). The vector has no rest because its second member has none, but its angle selects the joint resolver, which reads channel.rest.length. The probe throws instead of applying the vector's band and returning the contribution.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts
- size: function
- cause: joint resolution assumes an angle-bearing vector has a rest
- confidence: sure

## A flat role fold can overwrite an unread axis in a shared buffer
- where: src/engine/fold/roles/rolefold.ts:103 (role)
- scenario: Pack the values for two vec(2, sum()) alternatives into Float64Array.of(2, 4, 10, 20). Pass the same buffer as out with at = 2 and weights [0.5, 0.5, 0.5, 0.5] to reuse the input storage for the result. The first-axis result 3 replaces the second axis's first input 10 before it is read. The second output becomes 11.5 instead of 15.
- evidence: read
- severity: low
- size: function
- cause: output writes are interleaved with input reads
- confidence: sure

## A voice unshared by an earlier patch disappears from the current role fold
- where: src/engine/fold/roles/roles.ts:79 (foldRoles)
- scenario: With lanes enabled, use a spread copy of sum() to keep these voices on the general path. Cue a role patch that contributes 2 and calls a later ungrouped voice's fade({ subject: b, over: 100 }). Let that later voice contribute 4 and initially share one record. Probing a removes the later voice from sharers while the fold is gathering. Its new record is absent from the already-linked chain, and this probe returns 2 instead of 6. A subsequent probe can relink and recover the missing contribution.
- evidence: read
- severity: medium
- size: function
- cause: refreshing the sharer cursor leaves the chain at its old version
- confidence: sure

## A numeric lane can keep an absent role's rest-less channel latched
- where: src/engine/fold/roles/roles.ts:122 (foldRoles)
- scenario: Keep a numeric keys lane and an unrelated off-lane patch reaching subject A. With band thresholds 0.7 and 0.3, probe a role's tag at weight 1 on A and B, fade only A out of the tag voice, then probe A after the fade. The role has no members at that probe, but the numeric lane makes laned true and the absent role's band stays on. Cue another tag member in the same role at weight 0.5. The tag returns immediately on A with lanes on, while the same sequence with lanes off waits for weight 0.7.
- evidence: read
- severity: medium
- size: function
- cause: lane presence suppresses band resets for absent roles
- confidence: likely

## Files read

src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 4 findings, files read: 4 -->
