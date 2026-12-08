## Retiring a sparsely queried wide group retains its entire subject list across idle syncs
- where: src/engine/voice/gone/filed.ts:154 (Filed.unfile)
- scenario: Cue a voice naming a million subjects, look up one subject, and retire the voice without history. The dead group holds the entire list and membership map and queues a million store lookups even though it was filed under only one subject. The sweep takes hundreds of syncs to release the group and cannot release it while syncs are stopped. Cleanup should scale with the entries actually filed.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: sparse registration is discarded when scheduling removal
- confidence: sure

## A NaN subject prevents equivalent wide lists from sharing an index group
- where: src/engine/voice/gone/filed.ts:303 (equal)
- scenario: Repeatedly cue voices on the same array of 4,097 numeric keys, one of which is NaN. Named accepts NaN as a key, but each cue has a different list copy and this comparison rejects the matching NaN entries. Each voice gets its own group and the first lookup for each subject tests every group, although equivalent lists should share one.
- evidence: read
- severity: low
- fix:
- size: line
- cause: equality differs from subject key equality
- confidence: sure

## Seeking to before all departures leaves the previous gone list indexed indefinitely
- where: src/engine/voice/gone/gone.ts:55 (goneIndex)
- scenario: With history enabled, let many named voices finish, let a sync index them, then seek back to a frame before those voices were cued and play a new branch with no departures. The seek installs an empty gone list, so subsequent syncs skip expiry and never invalidate the old index. Its `of` array and named index still hold all the abandoned voices and their subject state until a subject drop or a new departure forces a rebuild. Replacing the gone list should release the stale index even when the replacement is empty.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/mix/move.ts
- size: function
- cause: lazy invalidation has no empty-list path on sync
- confidence: sure

## Rounding the scan cutoff can skip a voice already outside the history window
- where: src/engine/voice/gone/gone.ts:128 (expireGone)
- scenario: With a 1,000 ms window, seek to a frame after two voices have gone. Arrange for the lower-id voice to have retired at 1,000 ms and the higher-id one at 0.1 ms, so seek restores them in that order. At 1,000.1 ms the reach is slightly above 0.1 ms, but adding it to the stored slack (1,000 minus 0.1) rounds the cutoff to 1,000. The scan stops after the first voice, so the second is neither paged nor removed even though its timestamp is strictly below the reach.
- evidence: read
- severity: low
- fix:
- size: function
- cause: rounded time sum used as an exclusive scan bound
- confidence: sure

## Expiry keeps scanning for out-of-order voices long after the disorder is gone
- where: src/engine/voice/gone/gone.ts:128 (expireGone)
- scenario: With a two-hour history window, seek to a frame after an old low-id voice ended, while a higher-id voice that ended 90 minutes earlier is still in memory. The restored ID order establishes 90 minutes of slack. Let both expire and the gone list empty, then start churning short voices in chronological order. Expiry still scans up to 90 minutes of retained departures on every sync, even though the current list is chronological.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: expiry never resets or tightens the ordering bound
- confidence: sure

## Paging a general voice still walks and copies every permanently retained general voice
- where: src/engine/voice/gone/gone.ts:47 (remove)
- scenario: Use stored history and accumulate thousands of general voices cued without a descriptor. Then regularly cue and page short descriptor-backed general voices. The settled prefix skips the old voices in the expiry scan, but each page-out filters and reallocates the entire general index, including that growing prefix. The removal should cost work proportional to the general voices being removed.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: general index removal rebuilds the whole array
- confidence: sure

## Expiring a single named voice shifts the entire retained history
- where: src/engine/voice/gone/gone.ts:157 (expireGone)
- scenario: Keep a steady stream of short voices on one subject with an in-memory history long enough to hold thousands of departures. When one old voice crosses the window each sync, the scan finds it near the front, but compaction copies every remaining voice one slot earlier. The frame cost grows with the full history size even for ordered departures and a single removal.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: front expiry compacts a dense array
- confidence: sure

## Repeated voices on the fifth wide subject list each create a separate group
- where: src/engine/voice/gone/filed.ts:239 (Filed.match)
- scenario: Keep four voices active on four different lists of 5,000 subjects, then cue many voices on a fifth list of the same size. Even if these voices share the exact same Named list, its first group is appended after the first four and no subsequent cue can match it. Each new subject lookup then tests and files a separate group for each of those voices, so the index can hold one entry per subject per voice in the repeated cohort.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a fixed candidate prefix excludes all later groups
- confidence: sure

## Files read
src/engine/voice/gone/filed.ts
src/engine/voice/gone/gone.ts

<!-- done: 8 findings, files read: 2 -->
