## Dropping the last owing subject still blocks pull renumbering
- where: src/engine/lanes/subjects/owed.ts:27 (Owed.forget), src/engine/lanes/subjects/owed.ts:32 (Owed.any)
- scenario: After a fill, a previously numbered subject meets a newly started last lane with a function weight. The lane cannot be folded immediately by `foldNow`, so the subject owes it. Drop that subject, the only one owing, and swap the last subject into its place in a dense pull list before another fill. Forgetting the slot clears its debt stamp, but `any()` still returns true because its list remains. `renumber` refuses the move even when all its other conditions permit it, leaving the pull's slot order out of alignment with the list.
- evidence: read
- severity: low
- fix:
- size: function
- cause: list count used as live debt count
- confidence: sure

## A newly numbered subject can stay marked as reached by an unrelated off-lane voice
- where: src/engine/lanes/subjects/lanesubjects.ts:23 (number), src/engine/lanes/subjects/lanesubjects.ts:49 (renew)
- scenario: Qualify a mix with a laned numeric voice and a voice off lanes that names only subject A and writes a separate channel. Probe B for the first time after qualification. B gets the named-reach bit because the mix is partially laned, although A is the only subject the off-lane voice names. Ordinary fills do not rebuild that bit, so once B is fully laned, `alone(B)` still returns false and subsequent pulls keep excluding B from lane-only runs until the next reach rebuild. The same scene gives different reach answers depending on whether B was numbered before or after qualification. A subject first relinked after a seek has the same issue.
- evidence: read
- severity: low
- fix: src/engine/lanes/off.ts
- size: function
- cause: partial qualification used as subject-specific reach
- confidence: sure

## Files read

src/engine/lanes/subjects/bits.ts
src/engine/lanes/subjects/grow.ts
src/engine/lanes/subjects/lanesubjects.ts
src/engine/lanes/subjects/owed.ts

<!-- done: 2 findings, files read: 4 -->
