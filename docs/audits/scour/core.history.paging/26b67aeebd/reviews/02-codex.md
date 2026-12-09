## Scoped host touches accumulate across syncs when nothing probes the mix
- where: src/engine/history/host-touches.ts:36 (touchHost)
- scenario: With input history enabled, a host invalidates a subject with touch(subject) each frame while rendering is culled and keeps syncing the mix. Each frame allocates a new touch entry that retains the subject. The only pruning call is in recordHost, which runs on a read, so both the entries and their subject references survive indefinitely if rendering stays culled, even as the history window advances.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: touch expiry runs only on probe
- confidence: sure

## Keeping an unread preparation across a pause accumulates newly archived marks
- where: src/engine/history/paging.ts:146 (page)
- scenario: Prepare an old frame and leave it unread while the mix is paused. Keep delivering late beat announcements stamped before the current history window, such as buffered events replayed from a recording, and sync after each delivery. Paging appends their records to the prepared array even though the store already has them. The mix clock stands still, so the array has no expiry while these writes continue.
- evidence: read
- severity: medium
- size: function
- cause: archive buffer expires only as mix time advances
- confidence: sure

## Stamped announcements share mutable objects with their archive records
- where: src/engine/history/paging.ts:196 (pageTransport)
- scenario: Announce a mark at host time 500 before reaching it, advance far enough to archive it, then prepare and seek to a frame between the announcement and time 500. With an in-memory store that retains Paged values, backTo clears t on the retained announcement, which is the same object archived as record.data. A later load can consequently lose the frozen mix timestamp and resolve the mark through whichever pace is then available.
- evidence: read
- severity: medium
- size: function
- cause: live and archived marks alias
- confidence: sure

## Replayed touch frames cannot page a replacement snapshot
- where: src/engine/history/host-touches.ts:75 (restoreHostTouch)
- scenario: Touch and probe a subject with input history, let the frame page out, then prepare and seek to that frame. Change a declared host field and touch and probe the same subject again before the next sync. The restored frame has no pages map, so the new snapshot stays only in RAM. Once it ages out again a subsequent load returns the old snapshot for that same subject and frame, so historical assessment uses stale host-change data.
- evidence: read
- severity: medium
- size: function
- cause: restored frames have no writable paging map
- confidence: sure

## Paging retains primitive subjects after both the host and the store discard their history
- where: src/engine/history/page-records.ts:56 (Keys.key)
- scenario: Animate a changing set of entities identified by bigint IDs, using keyOf: String and a bounded history store. Drop old entities and expire their records in the store. Every ID ever used still occupies Keys.primitives for the lifetime of the mix, so the mix's memory grows with total entity turnover.
- evidence: read
- severity: medium
- fix: src/types/mix.ts
- size: design
- cause: strong reverse key table has no eviction or decoding path
- confidence: sure

## Archived mark gaps survive a cut that deletes all their marks
- where: src/engine/history/paging.ts:210 (pageTransport)
- scenario: After a retained frame at 750, deliver three late beat announcements at frame time 800 with host timestamps 100, 200 and 300, then sync at 825. With a 100 ms memory window, paging discards the middle announcement and summarizes it in markGap. Seek to 750 while it is still in memory and cut the future with a new host call. The archive cut removes all three announcements by sequence, but marks queried around timestamp 200 still throw HistoryMiss for the discarded branch.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: design
- cause: gap summary cannot distinguish the frames that announced discarded marks
- confidence: sure

## A second touch in one frame erases the host value used by the first step
- where: src/engine/history/host-touches.ts:46 (recordHostTouch)
- scenario: With input history and a fixed-step patch that reads a host field, probe one subject to log a baseline of 0 for the frame. Set the field to 1, touch a second subject, and probe it so it steps using 1. Restore the field to 0, touch and reprobe the second subject in the same frame. Touch does not rerun its step, but the second snapshot replaces the evidence that it stepped with 1. A reconstruction spanning that step can report exact because both the frame log and the surviving scoped snapshot show only 0.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/doubt.ts
- size: design
- cause: each subject frame stores only its last touched field values
- confidence: sure

## Files read

src/engine/history/host-touches.ts
src/engine/history/page-records.ts
src/engine/history/paged-marks.ts
src/engine/history/paging.ts

<!-- done: 7 findings, files read: 4 -->
