## A store following the documented load rule cannot restore every paged paused frame
- where: src/engine/history/unpage.ts:103 (preparedFrame)
- scenario: Sync several times at rate 0 within the host-time retention window, resume, and keep syncing until those frames are archived. With a store that returns the latest record at or before the requested time per key and all records after, prepare at that mix time and seek an earlier archived frame at the same time. The load returns only the last tied frame, and the seek tells the host to prepare again even though the same request can never return the missing frame.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/paging.ts
- size: design
- cause: time-only load contract for a numbered-frame lookup
- confidence: sure

## Collected subject keys accumulate for the life of a mix
- where: src/engine/history/paging.ts:77 (Keys)
- scenario: Keep a stored mix running over a succession of short-lived objects with unique IDs as keyOf. Drop the objects and let their in-memory history expire. Finalization moves every ID into collected, which has no eviction even when the host bounds the store and discards those subjects' records.
- evidence: read
- severity: medium
- size: design
- cause: unbounded collected-key tombstones
- confidence: sure

## Paging a rebase drops the stop clock from the archive
- where: src/engine/history/paging.ts:241 (pageTransport)
- scenario: Rebase a moving taped mix, then sync to resume. Pace.hold creates a stop clock and a resume clock in one frame at different host times. Once both age out, the pager emits them with the same store key and sequence. A store retaining one record per key and frame overwrites the stop clock with the resume clock, so after preparation the restored pace reads through the internal host-time hold using the previous moving clock.
- evidence: read
- severity: low
- fix: src/engine/history/unpage.ts
- size: function
- cause: two pace entries share one archive key
- confidence: sure

## A failed unpack consumes the preparation and leaves a partial restore
- where: src/engine/history/unpage.ts:28 (restore)
- scenario: Give a stateful patch an unpack callback that throws once and then succeeds. Prepare an archived time and project it. Restoration clears the prepared records and installs transport frames and earlier mix records before invoking unpack. When unpack throws, those changes remain, the floor stays in its old position, and immediately retrying the same project throws HistoryMiss instead of retrying the prepared restore.
- evidence: read
- severity: medium
- size: design
- cause: restore mutates live history and consumes the load before fallible callbacks finish
- confidence: sure

## A seek can silently cancel preparation of older history that survives the seek
- where: src/engine/history/paging.ts:263 (prepare)
- scenario: Start a delayed store load for an archived time, then seek back to a more recent frame still in memory. That cut clears the pending loads. Let the load resolve and await prepare, then seek to the older time. Prepare reports success without installing any records, so the second seek throws HistoryMiss even though the cut kept the target and its records.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: invalidated load resolves as if it installed coverage
- confidence: sure

## Archived step counts from a replacement subject life can restore into its previous life
- where: src/engine/history/unpage.ts:379 (lives)
- scenario: Drop a subject from a stateful voice, then probe it again and send steps from its new record before the next sync. Keep playing and probing until the new record's first sent counts age out through contribution.ts. That route pages counts without the life order. On restoration, the same-frame count defaults to order zero and is assigned to the life that ended at the drop. A read or seek that restores the replacement record loses its recorded step count.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: line
- cause: live sent-log paging omits the subject life order
- confidence: sure

## The store key overwrites distinct same-frame leavings of one subject
- where: src/engine/history/paging.ts:139 (pageOut)
- scenario: Read a subject through a stateful voice for several frames, then drop it, probe it again, and drop it again without syncing. The two lives leave with distinct orders but the same frame, voice and subject. When they expire, the store keeps only the second leaving because order lives in the payload. A prepared rewind to a frame before both drops loses the leaving record for the original life and can restore the replacement life's state instead.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/unpage.ts, test/store.ts
- size: design
- cause: a per-life order is carried in data but omitted from the archive key
- confidence: sure

## Files read

src/engine/history/paging.ts
src/engine/history/unpage.ts

<!-- done: 7 findings, files read: 2 -->
