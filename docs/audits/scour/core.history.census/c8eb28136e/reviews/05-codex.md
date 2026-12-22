## The census marks the lane decision stale even though describe reads it after a seek
- where: src/engine/history/census.ts:72 (voiceFields)
- scenario: Seek back with a surviving voice whose lanes have already decided its eligibility, then call mix.describe() before another lane decision. The outline reads the retained laneDecision directly, so clearing this supposedly unread field changes the reported lane from its last decision to "new".
- evidence: read
- severity: medium
- fix: test/engine/history/census.test.ts
- size: function
- cause: stale annotation overlooks the describe read
- confidence: sure

## The census gives places one copy fate even though forward and historical projections differ
- where: src/engine/history/census.ts:311 (mixFields)
- scenario: Place a subject on a mix with history, then project ahead. The projection starts with the same Places object via standIn, despite the census promising an object of its own. A retained historical projection instead gets a separate backTo view. The census test only checks the historical mix copy, so it does not flag the difference.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: design
- cause: single copy fate for two projection paths
- confidence: sure

## The census describes lastPoses as shared even when a forward projection wraps it
- where: src/engine/history/census.ts:243 (mixFields)
- scenario: Project ahead from a mix with sampled poses. copyAhead gives the projection a new Masked store around the live lastPoses, while the census defines share as starting with the same value or reference. The historical projection can share it, which is the path on which the census test checks the mix.
- evidence: read
- severity: low
- fix: test/engine/history/census.test.ts
- size: design
- cause: historical copy fate applied to forward projections
- confidence: sure

## Clearing the mix waking flag after a seek can suppress the wake the seek scheduled
- where: src/engine/history/census.ts:288 (mixFields)
- scenario: Write a voice control while the mix sleeps, let it wake, then seek to the frame containing the sleeping write. Seek restores the voice as dozed and sets mix.waking so the next sync wakes it again. The stale annotation tells the census checker it can clear the flag after seek, but move checks it before calling wake and would skip the still-pending wake.
- evidence: read
- severity: medium
- fix: test/engine/history/census.test.ts
- size: function
- cause: one stale annotation covers leftover and newly scheduled wakes
- confidence: sure

## Files read

src/engine/history/census.ts

<!-- done: 4 findings, files read: 1 -->
