## Retiring a sparsely queried long group schedules a sweep of its entire subject list
- where: src/engine/voice/gone/filed.ts:158 (Filed.unfile)
- scenario: Cue a voice over a million subjects, probe just one, and retire it. The index replaces the actual filing count of one with a million, retains the group and its subject list, and spends about 245 syncs walking the list even if the only entry was removed in the first sync. Repeated sparse cues can build a large teardown backlog. Cleanup should scale with the subjects actually filed.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: sweep debt uses list length instead of tracking filed subjects
- confidence: sure

## A NaN subject prevents otherwise identical wide lists from sharing a group
- where: src/engine/voice/gone/filed.ts:303 (equal)
- scenario: Cue several voices with separately constructed 4,096-number subject lists containing the same NaN in one slot. Subject membership uses SameValueZero, so the voices name the same subjects, but the group comparison rejects the NaN pair. Each cue files a new group under all 4,096 keys and later sweeps it separately.
- evidence: read
- severity: low
- fix:
- size: line
- cause: group equality differs from subject key equality
- confidence: sure

## A fifth same-size subject list cannot share a group even on repeated cues
- where: src/engine/voice/gone/filed.ts:236 (Filed.match)
- scenario: Keep four voices with different 4,096-subject lists active, then repeatedly cue voices over a fifth 4,096-subject list of the same size. Even if every new voice shares the same list reference, the fifth group's position is outside the search, so each cue adds 4,096 index entries. Probing a single subject on the fifth list has to merge and sort all its separate groups as well.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: match cap permanently excludes later groups
- confidence: sure

## An empty replacement gone list leaves the previous index retained indefinitely
- where: src/engine/voice/gone/gone.ts:52 (goneIndex)
- scenario: Let a voice retire under history so the gone index builds, then seek to a frame before that voice was cued. The seek replaces gone with an empty list. Subsequent syncs with no new retirements skip expiration, and sweeping only touches dead groups, so the index still retains its old list and the discarded voice's subject state until a later drop or retirement. Invalidating the old index when its list is replaced would release those references.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/mix/move.ts
- size: function
- cause: replacement invalidation depends on a later nonempty read
- confidence: sure

## One expired out-of-order voice can leave every sync scanning the full history window
- where: src/engine/voice/gone/gone.ts:128 (expireGone)
- scenario: After a seek reorders gone voices by cue id, an early-cued voice that finished much later can precede a much older completion. Once that older completion expires, its large inversion remains in slack. If the remaining completion times are ordered and span less than the old gap, subsequent syncs can still scan all retained voices just to find none eligible, even after every voice involved in the inversion is gone.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: expiration never retires stale slack
- confidence: sure

## Store paging retries an already rejected voice behind a younger survivor
- where: src/engine/voice/gone/gone.ts:148 (expireGone)
- scenario: After a seek rebuilds the gone list in cue order, a long-running first cue can have a recent completion ahead of thousands of old completions from later cues. With a history store, later voices lacking a registered patch name fail pageVoice on every intervening sync because the recent first voice prevents settled from advancing over them. Each permanent rejection should be remembered after its first attempt.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: paging rejection is tracked only for a contiguous prefix
- confidence: sure

## Rounding at the expiration boundary can hide an eligible out-of-order voice
- where: src/engine/voice/gone/gone.ts:132 (expireGone)
- scenario: For a gone list in cue order with reachedTo values 1024 and 1 minus 2^-50, and a reach of 1, subtraction rounds slack to 1023. The scan stops at the first voice because edge is exactly 1024, leaving the second voice in memory even though it finished strictly before reach. With the mix clock paused at that boundary, later expiration calls make the same decision.
- evidence: read
- severity: low
- fix:
- size: line
- cause: rounded slack is treated as an exact stopping bound
- confidence: sure

## Files read
src/engine/voice/gone/filed.ts
src/engine/voice/gone/gone.ts

<!-- done: 7 findings, files read: 2 -->
