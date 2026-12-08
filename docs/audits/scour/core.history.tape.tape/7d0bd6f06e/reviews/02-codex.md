## Unsubscribing a duplicate callback can change the order of the remaining listeners
- where: src/engine/history/tape/onseek.ts:15 (listen)
- scenario: Register callbacks A, B, A on the same mix, then invoke the disposer from the third registration. The next seek calls B then A because the disposer removed the first A. The first two registrations should still run in order A then B.
- evidence: read
- severity: low
- size: function
- cause: registrations identified by callback identity
- confidence: sure

## A callback that syncs its mix is replayed from the frame it ended in
- where: src/engine/history/tape/onseek.ts:70 (call)
- scenario: After syncing to 300, call a driver callback that logs mix.now and then syncs to 316. The original callback logs 300. Seek back to 200 and then forward to 310 and the callback has not run, because its only tape entry is stamped at 316. Replay through 316 starts the callback in the later frame, so its first read sees 316 instead of 300.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: call timestamp captured after callback moves the clock
- confidence: sure

## A cue made by a sleeping mix's driver starts too early on replay
- where: src/engine/history/tape/onseek.ts:95 (recordCall)
- scenario: Sync an empty mix at 100, read inert as true, and cue a 1,000 ms animated patch with no start inside mix.call. The first cue waits for the next sync at 300 and starts there. Seek back before 100 and then forward to 300. Replay moves the mix to 100 before calling the callback, where cue sees an awake mix and creates a voice starting at 100. The patch has already progressed at 300 instead of starting there.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: function
- cause: fresh cues during callback replay ignore the recorded wake time
- confidence: sure

## A nested replay clears the projection stage of an outer replay
- where: src/engine/history/tape/tape.ts:286 (replay)
- scenario: Use a TapeMaker wrapper that advances a second transport with recorded calls ahead immediately before delegating its redo to the underlying tape. Project the first mix across a recorded cue. The second transport's replay exits by setting the module-wide stage to live. When the wrapper delegates, the cue is applied to the live first mix instead of its projection copy. The projection should use the copy and leave the live mix unchanged.
- evidence: read
- severity: medium
- size: design
- cause: shared replay context reset instead of restored on nested replay
- confidence: sure

## A listener registered after a seek lands can receive that seek
- where: src/engine/history/tape/onseek.ts:36 (told)
- scenario: Register a transport onSeek listener that subscribes a new onSeek listener on an existing member mix. Seek the transport once. The new mix listener receives the seek that had already landed before it registered, because only the members are captured up front and their listeners are read after the transport callback. Its first notification should be the next seek.
- evidence: read
- severity: low
- size: function
- cause: listener lists captured after notification has started
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/tape.ts

<!-- done: 5 findings, files read: 2 -->
