## Paging successive lives of one subject in one frame overwrites earlier lives
- where: src/engine/history/paging.ts:138 (pageOut)
- scenario: Probe a subject on a stateful voice, then drop and re-probe it more than once before the next sync. The separate left records carry different life orders in their payloads but share the same mix, stream, voice, subject and sequence. A store following the documented one-record-per-key-and-frame contract, including test/store.ts, keeps just the last departure. After the earlier departing life ages out, a projection to a preceding frame can no longer recover its held state or assign its paged snapshots to that life.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/unpage.ts, test/store.ts
- size: design
- cause: life order excluded from storage identity
- confidence: sure

## Restoring motion read markers loses subjects that share the first retained frame
- where: src/engine/history/unpage.ts:316 (unpageVoice)
- scenario: With a zero-length in-memory history window and a store, probe more than 64 subjects of one staggered motion voice in its current frame, which is also the oldest retained frame. At its 64-entry pruning threshold, metLeft pages the earlier subjects and appends the next subject with the same sequence. Prepare and seek to the preceding frame. Unpage drops the paged subjects because their sequence equals the first retained sequence, so seek does not put them back into the voice's unread set.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sequence-only merge for subject-specific markers
- confidence: sure

## Collected object subject keys accumulate in memory for the life of a mix
- where: src/engine/history/paging.ts:82 (Keys)
- scenario: Use keyOf to give each transient scene object its own ID, probe and drop it, and let it be collected. Even if the host bounds the history store, every collected ID stays in Keys.collected until that exact key is reused, which never happens with unique session IDs. Memory grows with the total number of objects seen.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/unpage.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: permanent tombstones for collected subject keys
- confidence: sure

## A rebased clock loses one half of its hold when both halves are paged
- where: src/engine/history/paging.ts:242 (pageTransport)
- scenario: Rebase a running taped mix, then sync and keep playing until both clocks introduced by Pace.hold leave memory. The stop and resume clocks share one sequence and the same storage key. A conforming store retains only the last write, so preparing old history cannot reconstruct the hold, and the restored pace extrapolates the preceding rate through it.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: two pace segments written to one frame key
- confidence: sure

## A store implementing the documented load window cannot prepare every paged paused frame
- where: src/engine/history/unpage.ts:106 (preparedFrame)
- scenario: Use a store that returns one latest record at or before the requested time for each stream key, followed by records strictly after that time. Pause at 100 and sync several times there, then resume and let them page out. After prepare(100), seeking or projecting by the number of an earlier paused frame fails because the store returned only the last archived frame at 100. Loading at an earlier mix time works around the problem only if the caller knows to ask for one and the store still has that earlier window.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/paging.ts
- size: design
- cause: time-based store window excludes earlier records tied at the requested time
- confidence: sure

## Announced marks retained for recent frames never expire when announcements stop
- where: src/engine/history/paging.ts:212 (pageTransport)
- scenario: Announce a burst of backdated marks with the same name and score across recent frames. Paging retains many of them as endpoints for the frames that knew different prefixes of the burst. Let all those frames age out without announcing anything else. The paged marks are never reconsidered, so the transport retains the burst indefinitely even though only the surviving query endpoints are needed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: endpoint pruning triggered only by newly paged marks
- confidence: sure

## Range queries silently omit paged announcements between retained endpoints
- where: src/engine/history/paging.ts:233 (pageTransport)
- scenario: Announce the same beat name on the same score at 100, 200 and 300, then let the frames that carry those announcements age out while the mix stays on the transport. A marks(190, 210) query promises every mark in that host-time window but returns no beat once paging removes the middle one. The range query neither accesses the archived announcement nor signals that its answer is incomplete.
- evidence: read
- severity: medium
- fix: src/engine/marks/listed.ts, src/types/mix.ts, src/types/transport.ts
- size: design
- cause: anchor endpoint retention reused for mark enumeration
- confidence: sure

## Archived sends without life order are restored to the preceding subject life
- where: src/engine/history/unpage.ts:371 (lives)
- scenario: Drop a subject and probe it again in the same frame on a stepped patch that emits events. Keep the second life active until logSend pages its counts for that frame. Those records have no life order and unpage treats them as order zero, so the previous life's leaving claims the counts. A seek and replay can then apply the wrong already-sent step boundary for the new life.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: line
- cause: ordinary sent paging omits subject life order
- confidence: sure

## Files read

src/engine/history/paging.ts
src/engine/history/unpage.ts

<!-- done: 8 findings, files read: 2 -->
