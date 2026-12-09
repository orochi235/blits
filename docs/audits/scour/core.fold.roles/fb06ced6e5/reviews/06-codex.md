## A role can fold at a member's place before that member starts for the subject
- where: src/engine/fold/roles/roles.ts:82 (foldRoles)
- scenario: With lanes disabled, cue A in role r with a stagger that delays the subject by 100 ms, then cue an ordinary last-channel writer B, then cue an immediate writer C in role r. Use looping patches and no freeze before A's start. During the first 100 ms, contribution returns null for A because its subject is still waiting, but A's record reaches the subject and the voice is live. foldRoles registers A as the lead and folds C before B, so B wins. A is still waiting for this subject, so C should lead and win, matching the lane path's exclusion of a subject whose member has yet to start.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: null reads for waiting subjects count as active role membership
- confidence: sure

## An off-lane role's band stays latched across a gap when unrelated lanes are active
- where: src/engine/fold/roles/roles.ts:122 (foldRoles)
- scenario: Run a steady laned sum on x alongside a steady off-lane writer on a separate string channel for A, so A still runs the general fold. Set the band to on=0.7 and off=0.3. Cue a tag writer in role r for subject A at weight 1 and another in r for subject B. Probe A, retire its writer, then sync and probe A during the gap while the writer for B keeps r live. Cue a new tag writer for A in r at weight 0.5. The live name survives chain pruning, and the gap probe skips clearing the latch because the unrelated x lane served A. The new tag appears at 0.5; it should stay off as it does when the gap is probed with lanes disabled.
- evidence: read
- severity: medium
- size: function
- cause: the presence of any lane suppresses reset for absent off-lane roles
- confidence: likely

## A flat role can overwrite an unread axis when the output shares input storage
- where: src/engine/fold/roles/rolefold.ts:103 (role)
- scenario: Reduce two alternatives for vec(2, sum()) in a packed Float64Array containing [10, 10, 20, 40], with weights [0.5, 0.5, 0.5, 0.5]. Pass the input array as out with at=2 to store the result in that buffer. The first axis writes 10 at index 2 before the second axis reads it, so the result is [10, 25] instead of [10, 30]. The documented flat-array interface does not require separate storage.
- evidence: read
- severity: low
- size: function
- cause: output writes are interleaved with unread input columns
- confidence: sure

## Files read

src/engine/fold/roles/role.ts
src/engine/fold/roles/rolefold.ts
src/engine/fold/roles/roles.ts
src/engine/fold/roles/roster.ts

<!-- done: 3 findings, files read: 4 -->
