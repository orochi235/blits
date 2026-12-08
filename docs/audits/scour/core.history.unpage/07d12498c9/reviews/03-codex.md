## A pending prepare can restore records from a discarded future
- where: src/engine/history/paging.ts:207 (prepare)
- scenario: Start an asynchronous store load that captures the current records, then branch from an in-memory frame while the load is pending. The branch cuts the store and any already loaded records. When the old response arrives, prepare installs the pre-cut snapshot, and a subsequent old read can put discarded frames and marks back into memory.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: pending loads ignore cuts
- confidence: sure

## Records paged while the store is loading can be lost from the prepared range
- where: src/engine/history/paging.ts:206 (prepare)
- scenario: A store snapshots the requested records and returns them asynchronously. The mix keeps syncing and evicts more frames and snapshots before the load resolves. page only appends to an already installed load, so these evictions are absent when cover restores the result and declares the entire interval covered.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: eviction tracking starts after the asynchronous load
- confidence: sure

## Unordered store frames can corrupt time-based reads
- where: src/engine/history/unpage.ts:151 (unpageTransport)
- scenario: A store returns all required frames in descending sequence order, which the HistoryStore contract permits. Restoration prepends them in that order, so frame lookup receives a misordered log and a time-based seek or projection can select the wrong frame.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: transport frame restoration skips sorting
- confidence: sure

## Paging can remove the only announced mark matching both a name and a tag
- where: src/engine/history/paging.ts:195 (endMarks)
- scenario: Announce these name/tag pairs in increasing time order on one score: beat/a, other/b, beat/b, beat/a, other/b. Once all five are older than memory, the middle mark is an endpoint for neither beat alone nor b alone and gets discarded. A newly cued anchor asking for name beat and tag b waits even though the host announced a matching mark.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: endpoint buckets omit combined name and tag
- confidence: sure

## An in-memory rewind can lose the mark that should become the latest again
- where: src/engine/history/paging.ts:163 (pageTransport)
- scenario: Announce beat at 10 and 20, then at host time 1000 announce a backdated beat at 30. With 100 ms of memory, the next sync keeps the first and third marks and evicts the second. Seek to an existing frame at 990, which is still in memory. The rewind removes the third announcement because it was made later, leaving a new latest-beat anchor to pick 10 instead of 20.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: design
- cause: retained endpoints ignore the announcement frame of a competing mark
- confidence: sure

## Mark listings silently omit paged announcements inside the requested time range
- where: src/engine/history/paging.ts:165 (pageTransport)
- scenario: Announce the same beat at 10, 20 and 30, advance until all three page out, and ask marks(0, 40). The listing sees only the first and last announcements kept by the compaction. The public marks API promises every announced mark in range and provides no miss indication when the middle one was paged.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts, src/types/mix.ts, src/types/transport.ts
- size: design
- cause: range listings share the compacted anchor index
- confidence: sure

## Frame seek preflight queues seeks for frames that were never held
- where: src/engine/history/unpage.ts:102 (reachable)
- scenario: On a store-backed transport held by the debugger, seek to frame -1. The preflight accepts -1 because it is an integer below the first surviving frame. Releasing the hold runs the invalid seek and reports its error asynchronously. The original call should reject the frame immediately.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: assumes every integer below the memory boundary was paged
- confidence: sure

## A large eviction batch can throw after writing to the store
- where: src/engine/history/paging.ts:117 (page)
- scenario: Keep more than the runtime's argument limit worth of frames inside one history window, prepare an older time, then sync forward by exactly one window with densely spaced prior frames. A single eviction batch can exceed the argument limit for push(...records). The store has already received the batch and the frames have already been shed, while the prepared range and memory floor still describe the old state.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: unbounded spread into a function call
- confidence: sure

## Preparing a paused frame's mix time can leave that frame unavailable
- where: src/engine/history/paging.ts:205 (prepare)
- scenario: Play several frames in a short pause at mix time 100, resume, and sync until the memory floor is exactly 100. Paging has removed the earlier paused frames while keeping the last one at 100. prepare(100) skips the store, and even if prepare(99) loads those frames, coverFrame skips merging them because memory reaches time 100. Once the floor advances, a store that returns the documented latest frame at or before 100 can still omit the requested frame in favor of the last one at that time.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts, src/types/history.ts
- size: design
- cause: time-based preparation cannot select a numbered frame among equal timestamps
- confidence: sure

## Rewinding a released motion run can resurrect a collected object as a string subject
- where: src/engine/history/unpage.ts:280 (unpageVoice)
- scenario: Release an object subject whose history key is a string, let the release page out, and let the object be collected. Prepare and seek to before the release. Key lookup falls back to the string, and rewind installs a motion slot for that string. The caller can no longer use the object or drop its slot by object identity, so repeated rewinds can bring unreachable runs back into live storage.
- evidence: read
- severity: low
- fix: src/engine/history/paging.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: collected object keys are indistinguishable from primitive subjects during restoration
- confidence: sure

## Preparing NaN can make all subsequent history checks fail
- where: src/engine/history/paging.ts:207 (prepare)
- scenario: Pass an invalid timestamp such as Number('invalid') to prepare with a store that returns all records. The load installs a NaN lower bound. An ordinary seek past memory then accepts the batch because NaN is never greater than the requested time, and sets the transport floor to NaN. Subsequent reach checks fail even for frames still in memory, and paging cannot advance the floor.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: unvalidated preparation time
- confidence: sure

## Files read

src/engine/history/paging.ts
src/engine/history/unpage.ts

<!-- done: 11 findings, files read: 2 -->
