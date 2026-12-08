## A role keeps a channel switched on after its weight drops to zero
- where: src/engine/fold/roles/roles.ts:145 (foldRoles)
- scenario: With a band of 0.4–0.6 and lanes disabled, put a label writer and a full-weight position writer in one role. Probe with label weights 1, 0, and 0.5 on consecutive frames. The label reappears at 0.5, even though zero crossed the off threshold and 0.5 cannot switch it back on.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/role.ts
- size: function
- cause: the off transition checks total role weight, while the per-channel loop skips slots with no current weight
- confidence: sure

## Previously used role names accumulate on a subject's chain
- where: src/engine/fold/roles/roles.ts:143 (foldRoles)
- scenario: Keep probing a long-lived subject while cueing and retiring short-lived voices with fresh role names. Every positively weighted role adds an entry, even if it only writes a sum channel. No entry is removed when a role's last voice retires, and relinking transfers the map to the next head, so the retained map grows with the total number of roles ever played.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: role band state is retained for the lifetime of the subject chain
- confidence: sure

## Flat role folding ignores later axis weights in a mixed scalar vector
- where: src/engine/fold/roles/rolefold.ts:53 (role)
- scenario: Call role on vec([sum(), mul()]) with one alternative, values [10, 3] and weights [0, 1]. The helper returns [0, 1] and reports zero weight on both axes. The same voice with axes [0, 1] in a mix gives [0, 3] and takes full weight on the second axis. Both members are scalar.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mixed scalar arithmetic is classified as own and sent through first-axis whole-channel weighting
- confidence: sure

## A finite value overflows when the flat role helper weighs a single alternative
- where: src/engine/fold/roles/rolefold.ts:89 (role)
- scenario: Fold role(sum()) with values [1e308], weights [2], and one member. The weighted numerator overflows, so the result is Infinity. The role should keep the sole alternative's value and fold it at the capped weight of 1, yielding 1e308.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the weighted numerator can overflow before normalization
- confidence: sure

## A nested probe can overwrite a keyframe value already gathered for the outer subject
- where: src/engine/fold/roles/roles.ts:87 (foldRoles)
- scenario: With lanes disabled, cue a staggered vector keyframe voice in a role. A later function patch, only when called for subject A, probes subject B. At a time when both subjects are between the same stops at different phases, B's read rewrites the keyframe voice's in-place interpolation buffer. The outer probe then uses B's interpolated vector for A.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: deferred folding holds references to interpolation arrays shared between subjects
- confidence: sure

## Unsharing an earlier voice during a patch read skips a later sharer
- where: src/engine/fold/roles/roles.ts:75 (foldRoles)
- scenario: In a mix using the general fold for a probe, cue a sharing numeric voice, a role patch, and another sharing numeric voice in that order. Have the role patch call fade({ subject: anotherSubject, over: 100 }) on the first voice. That removes the first voice from the sharers array after the fold has advanced its cursor past it. The last voice moves behind the cursor and contributes nothing to this probe.
- evidence: read
- severity: medium
- fix: src/engine/fold/fold.ts
- size: function
- cause: the sharer cursor is only reconciled after reading the current sharer
- confidence: sure

## A NaN weight suppresses other members of a role
- where: src/engine/fold/roles/role.ts:106 (foldRole)
- scenario: In a mix with lanes disabled, give one role member a valid full-weight position and another a signal that returns NaN for one frame, for example while normalizing an input across a zero-length interval. The second patch is treated as silent by contribution, but its NaN enters the role sum and foldRoles drops the first member too. The valid member should still contribute.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: role totals include invalid weights and the member loop does not require a positive weight
- confidence: sure

## An angle in a mixed scalar vector is folded in cue order
- where: src/engine/fold/roles/role.ts:121 (foldRole)
- scenario: With lanes disabled, cue three equally weighted members writing vec([mul(), angle({ turn: 360 })]) with headings 120, 240, and 0 degrees, in that order. The role lerps to 180 degrees and then to 120 degrees. The three directions cancel, so the documented angular rule takes each the short way from rest and gives 0 degrees.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts, src/engine/fold/vec/vec.ts
- size: function
- cause: a mixed vector's numeric metadata loses its angle turns before foldRole selects the averaging path
- confidence: sure

## A bounded role retains its band state when every member is outside its bound
- where: src/engine/fold/roles/roles.ts:77 (foldRoles)
- scenario: Put one label-writing function patch in a role with a moving within bound and a band of 0.4–0.6. Probe inside at weight 1, move the bound away and probe at effective weight 0, then move it back and probe at 0.5. The outside read returns null with weight 0 and never registers the role for the off transition, so the label reappears at 0.5 instead of waiting for 0.6.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: null reads bypass both the per-voice band reset and registration for the role-wide reset
- confidence: sure

## Files read

src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 9 findings, files read: 4 -->
