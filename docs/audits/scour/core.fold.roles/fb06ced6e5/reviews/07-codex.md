## A wide flat role can overwrite a later member's input before reading it
- where: src/engine/fold/roles/rolefold.ts:229 (byMember)
- scenario: Fold one member of vec([sum(), mul()]) using Float64Array.of(4, 3, 0) for both values and out, with weights [1, 1] and out offset 1. The sum writes 4 into values[1] before the multiplier reads it, giving [4, 4] at the output offset instead of [4, 3]. The numeric flat role explicitly supports the same overlapping buffers.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/rolefold.ts
- size: function
- cause: writes output between member reads
- confidence: sure

## Nesting an angle vector inside a flat role changes how its headings average
- where: src/engine/fold/roles/rolefold.ts:216 (byMember)
- scenario: Fold three equally weighted alternatives of vec([vec([angle({ turn: 360 }), sum()]), sum()]) with headings 120, 240 and 0 and zero on the other axes. The flat role lerps the inner vector sequentially, yielding 120 degrees. The mix resolves the nested heading with meanTurn, which yields 0 for these three cancelling directions.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/rolefold.ts
- size: function
- cause: nested angle members use sequential lerp
- confidence: sure

## An ordered color in a vector can make a sibling channel's lerp throw
- where: src/engine/fold/roles/first.ts:49 (roleTravelOf)
- scenario: Build a vec with an ordered color and a two-axis custom array channel whose lerp method uses this.rest as its neutral point. Cue two positive-weight members of one role writing the vector, with lanes disabled. The ordered color selects the custom role travel path, which extracts the sibling's lerp and calls it without its channel receiver. The sibling throws when it accesses this.rest. The ordinary vector lerp calls that same method with its receiver.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/first.ts
- size: line
- cause: extracted channel method loses its receiver
- confidence: sure

## A later channel throwing can leave a role's live band ahead of its history
- where: src/engine/fold/roles/roles.ts:239 (foldRoles)
- scenario: With history enabled and a 0.4 off / 0.6 on band, read a role that writes a last() label followed by a custom channel. At weight 0.7, the label switches on, then the custom channel's fold throws. Catch the error. A later live probe at weight 0.5 keeps the label on, but the failed frame never logged the on state, so seeking back to that frame restores an off or unset band. The ordinary voice apply path records band changes in finally even if a later channel throws.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/roles.ts
- size: function
- cause: band history is written only after a successful contribution pass
- confidence: sure

## Files read

src/engine/fold/roles/first.ts
src/engine/fold/roles/layerfold.ts
src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 4 findings, files read: 6 -->
