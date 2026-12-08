## Role bands stay latched when a role stops writing a channel
- where: src/engine/fold/roles/roles.ts:116 (foldRoles)
- scenario: Give a last() channel a band with on=0.7 and off=0.3. Probe a role writing it at 0.8, then move the subject outside all its members' bounds and probe again. The reads return null, so there is no group to turn the band off. Move back inside with weight 0.5 and the value switches on from the stale latch. The same stale latch occurs if a role still contributes to other channels but none of its members writes this one.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: band updates only visit gathered groups and touched slots
- confidence: sure

## An exception can leave axis-weight marks set for the next fold
- where: src/engine/fold/roles/role.ts:102 (foldRole)
- scenario: Probe a role with explicit axis weights on one vec channel and two members whose custom lerp on another channel throws once. markAxial sets the vec's mark before that lerp, but the clear at the end is skipped. On a later probe at the same nesting depth, a role with no explicit axis weights inherits the mark and can take the per-axis fold path instead of its whole-vec fold path.
- evidence: read
- severity: low
- fix: src/engine/fold/roles/roles.ts
- size: line
- cause: axial scratch cleared only on success
- confidence: sure

## A nested probe can overwrite a contribution the outer role fold already gathered
- where: src/engine/fold/roles/roles.ts:87 (foldRoles)
- scenario: Cue a vec keys voice in a role with different staggered phases for subjects A and B. During A's probe, a later function patch probes B, guarded so it does not recurse on B. The keys read for B rewrites the per-voice interpolation scratch still referenced by A's gathered delta. The outer fold uses B's vector at A's weight instead of A's vector. The same deferred reference exists for non-role keys voices whenever this fold path is active.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: deferred fold holds borrowed per-voice scratch across later patch calls
- confidence: sure

## A role can move past an intervening override when its first member leaves a bound
- where: src/engine/fold/roles/roles.ts:77 (foldRoles)
- scenario: With lanes off, cue A in role r, then standalone B, then C in role r, all writing distinct last() values. Keep C at full weight and lower A to zero. B wins because the role folds at A's place. If A's zero comes from being outside its within bound, the read returns null and the role instead folds at C's place, so C wins despite the same weights and cue order.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: an early null read discards a zero-weight member's position
- confidence: sure

## A subject retains band entries for every role name it has ever seen
- where: src/engine/fold/roles/roles.ts:143 (foldRoles)
- scenario: Keep probing one subject while cueing and retiring short-lived voices under fresh role names, such as a role per transition ID. Each positive role inserts a channel-sized Uint8Array, even if its writes are all scalable. Relinking carries the map forward and ending a voice never removes its role's entry, so storage grows with the number of retired roles for that subject.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/roster.ts, src/engine/voice/records/chain.ts
- size: design
- cause: role band map has no eviction
- confidence: sure

## The flat numeric role can overflow while averaging finite values
- where: src/engine/fold/roles/rolefold.ts:94 (role)
- scenario: Fold two sum() alternatives of 1e308 at weight 1 each. The flat fold adds their weighted values first and produces Infinity. A mix lerps between the two identical finite values and folds 1e308 at capped weight 1.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: weighted sum overflows before division
- confidence: sure

## Mutating a reused cue spec can make the role count disagree with the voices
- where: src/engine/fold/roles/roster.ts:14 (tally)
- scenario: Cue a voice from a mutable options object without a role, then assign that object's role before reusing it for another cue. The first voice still references the object, so foldRoles now groups both voices, although only the second was counted as a role voice. Retiring the first then decrements the count to zero while the second still has a role.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: mutable cue spec is tallied at different times
- confidence: sure

## A NaN weight from one role member hides other members with valid weights
- where: src/engine/fold/roles/role.ts:106 (foldRole)
- scenario: In a mix with lanes off, cue a function patch in a role with a weight signal that returns NaN for one subject, and another member writing x=10 at weight 1. The first patch is treated as silent and supplies no delta values, but its NaN weight poisons the role total. foldRoles drops the entire contribution and x stays at rest.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: group sum includes weights that the read treats as silent
- confidence: sure

## Flat roles ignore independent weights on mixed scalar vectors
- where: src/engine/fold/roles/rolefold.ts:53 (role)
- scenario: Use role(vec([sum(), mul()])) for one alternative with values [10, 3] and axis weights [0, 1]. The flat fold takes the first axis's weight for the whole vector and returns [0, 1] with taken [0, 0]. A mix given the same axis weights returns [0, 3].
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: mixed scalar arithmetic is mistaken for an indivisible value
- confidence: sure

## Files read

src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 9 findings, files read: 4 -->
