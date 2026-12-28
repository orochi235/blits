## Layered angle runs change the role's cancellation result when the lower layer rotates
- where: src/engine/fold/roles/layerfold.ts:121 (layered)
- scenario: On angle({ turn: 360 }), put a full replace at 90 below a mix run with headings 0 and 180 at weight 0.5 each. The run averages relative headings -90 and 90 and returns 90. A role averages the original cancelling headings to -90, so the fully covering run should end at -90 modulo 360.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: angle coordinates are shifted before the role's zero-anchored cancellation rule
- confidence: sure

## A nested probe can remove a later sharer from the current role fold
- where: src/engine/fold/roles/roles.ts:92 (foldRoles)
- scenario: Use the setup in test/engine/voice/records/everyone.test.ts's nested-probe chain refresh test, adding role: 'r' to the first, subject-specific cue. Its patch probes b, where the later sharing patch calls setting.keep and becomes per-subject. The outer fold notices the sharer list changed but keeps walking its original chain, which never contained the later voice. Probe(a) returns x = 1 instead of 3 the first time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the sharing cursor is refreshed without relinking the remaining chain
- confidence: sure

## Flat roles depend on cue order for nested heading axes
- where: src/engine/fold/roles/rolefold.ts:202 (byMember)
- scenario: Fold role(vec([vec(2, angle()), sum()])) with two equally weighted alternatives [270, 0, 0] and [90, 0, 0]. The nested member's lerp takes the first heading to 180, which folds to -180. Reversing the alternatives gives 0. The mix resolves the nested heading as a circular mean and gives 0 in both orders.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: circular gathering only checks immediate scalar members
- confidence: sure

## Flat roles overwrite unread input when a mixed vector folds into its input buffer
- where: src/engine/fold/roles/rolefold.ts:229 (byMember)
- scenario: Use role(vec([sum(), mul()])) with two alternatives, values Float64Array.of(10, 30, 2, 4), four weights of 0.5, and pass values as out at offset 2. This is the same in-place column layout tested for role(vec(2, sum())). The first member writes 20 over the next member's first input, so the result is [20, 12] instead of [20, 3].
- evidence: read
- severity: medium
- fix:
- size: function
- cause: member results are published before gathering all input columns
- confidence: sure

## An ordered color member makes sibling array lerps lose their channel receiver
- where: src/engine/fold/roles/first.ts:49 (roleTravelOf)
- scenario: In a lanes-disabled mix, use vec([color(overlay()), custom]) where custom is a Channel<number[]> with rest [0, 0] and a method lerp that maps over this.rest to interpolate both components. Cue two positive-weight members of one role with complete vectors. The ordered color activates the vector's role travel, which calls the custom method detached and throws when it reads this.rest. The vector's ordinary lerp calls the same method with the channel receiver.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: array member fallback lerp is called as an unbound function
- confidence: sure

## A seek back can restore a role band that switched off in a silent frame
- where: src/engine/fold/roles/roles.ts:160 (foldRoles)
- scenario: In a taped mix, use one function-patch voice in a role writing last(), with band on 0.6 and off 0.4. Probe at weight 0.8, then at zero on the next frame. The zero frame resets the live map but the patch returns no delta, so the role has no gathered lead and its off state never reaches the band log. Advance, seek back to the zero frame, then raise the weight to 0.5 before probing. The fold can seed from the old on mark and show the value, although the recorded zero frame switched it off.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the missing-group reset bypasses role band history
- confidence: likely

## Files read

src/engine/fold/roles/first.ts
src/engine/fold/roles/layerfold.ts
src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 6 findings, files read: 6 -->
