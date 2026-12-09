## A numbered seek into a paged pause can fail after a successful prepare
- where: src/engine/history/unpage.ts:106 (preparedFrame)
- scenario: Use a store that implements the documented load rule of returning the latest record at or before the requested time plus all later records. Pause at mix time 100, sync several frames at that time, then let those frames page out. Prepare 100 and seek to an earlier numbered frame in the pause. The store can omit that frame under the load rule, so the seek throws and recommends a prepare that cannot retrieve it. Numbered seeks need the requested frame and the state records preceding it even when several frames share its timestamp.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/paging.ts
- size: design
- cause: time-only load contract for frame-specific restores
- confidence: sure

## Collected object subjects leave permanent keys in the mix
- where: src/engine/history/paging.ts:77 (Keys)
- scenario: Keep a paged mix alive while it processes successive batches of temporary object subjects with unique keys. After a batch leaves history in memory and the objects are collected, the registry moves each key into collected, where it remains for the life of the mix even if the store has discarded every record for the key. Memory grows with all object subjects ever seen.
- evidence: read
- severity: medium
- size: design
- cause: unbounded tombstones for collected subjects
- confidence: sure

## A second drop in one frame overwrites the leaving needed to read that frame
- where: src/engine/history/paging.ts:138 (pageOut)
- scenario: Probe a stateful subject with accumulated state, drop it, probe it again to start fresh, and drop it again before the next sync. Both leavings have the same mix, stream, voice, subject and frame. Once they expire, the store's documented one-record-per-key rule overwrites the first leaving with the second even though their payload orders differ. A strict projection to that frame uses the fresh life's leaving instead of the original state it showed before either drop.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts, src/engine/history/leave-expiry.ts, src/types/history.ts
- size: design
- cause: storage identity omits the leaving order
- confidence: sure

## A paged send from a new subject life is restored to the old life
- where: src/engine/history/unpage.ts:371 (lives)
- scenario: Drop a subject and probe it again in the same frame on a stateful voice that emits step events. Let the new life's send count for that frame age out through logSend as later steps send, then load the history and rewind. logSend pages the count without the life order, so lives compares order zero to the earlier leaving and puts the new count into the departed record. The live record then lacks its count at the rewind frame and can replay events it had already sent.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: line
- cause: regular sent paging omits the subject life order
- confidence: sure

## Preparing a frame with a late control change can lose the control value the frame showed
- where: src/engine/history/paging.ts:263 (prepare)
- scenario: Set a playing voice's weight to 0.25, let a later frame show that weight, then change it to 0.75 after probing that frame. Once both control records have paged out, a store following the documented latest-at-or-before rule returns the late 0.75 record for prepare at that frame and omits the preceding 0.25 record. A strict project cannot recover the value in force at the read boundary and uses 0.75 instead of 0.25.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/unpage.ts
- size: design
- cause: the time-only predecessor rule drops the control needed before late calls
- confidence: sure

## An unusable older preparation blocks a valid later paged read
- where: src/engine/history/unpage.ts:72 (covering)
- scenario: A bounded store has discarded a completed described voice but retains frames from before and after it ended, and the host still holds its handle. Prepare a retained frame before the voice ended, then prepare and project a later paged frame after it ended. prepare keeps the older load, and covering checks missing voices from that load's start. The later projection throws HistoryMiss for a voice that was already gone at the requested frame. Repeating prepare for the later time keeps the same cache and repeats the failure.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: function
- cause: missing-voice validation uses the load boundary instead of the read boundary
- confidence: sure

## Files read
src/engine/history/paging.ts
src/engine/history/unpage.ts

<!-- done: 6 findings, files read: 2 -->
