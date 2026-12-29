## A seek reports a stale destination after a booking cancellation seeks again
- where: src/engine/history/seek/entry.ts:132 (seekUntold)
- scenario: A seek back to 200 cancels a future booking. Its cancel callback seeks back to 100 once. The inner seek lands and tells listeners, then the outer seek increments the generation and tells listeners it landed at 200, even though the transport stands at 100. The outer notification should be suppressed when the cancellation callback moves the transport again, as it is for a nested seek from onWake.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: seek generation assigned after synchronous booking callbacks
- confidence: sure

## A booking cancellation that seeks again can reset a reverse drive to the superseded time
- where: src/engine/history/seek/seek.ts:475 (seekTo)
- scenario: While a reverse drive runs, seek back to 200 and have the cancellation of a future booking seek again to 100. The inner seek moves the drive's anchor to 100. The outer seek then resets that anchor to 200. The next sync follows the old target instead of continuing from 100.
- evidence: read
- severity: medium
- size: line
- cause: drive reanchored after reentrant booking cancellation
- confidence: sure

## A failed forward seek brings back a mix dropped before the attempt
- where: src/engine/history/seek/seek.ts:426 (seekTo)
- scenario: On a two-mix transport, sync to 50 and drop the first mix in that frame. Seek ahead to 150 with a fit on the remaining mix that throws, as in the forward-seek rollback regression. The rollback restores the saved tape depth, then uses the ordinary exact-frame rewind, which reattaches drops from frame 50. The first mix should still be dropped, and its drop entry is already behind the saved tape cursor.
- evidence: read
- severity: medium
- size: function
- cause: rollback uses exact-frame pre-drop restoration
- confidence: sure

## A failed seek discards the grid held over recorded playback
- where: src/engine/history/seek/seek.ts:353 (seekTo)
- scenario: Seek back with recorded calls still ahead, set a different grid, and try to seek forward into a frame where a span fit throws. The attempt releases the grid before saving rollback state. After the error the mix samples using the recorded grid instead of the grid the host had set before the attempt.
- evidence: read
- severity: medium
- size: function
- cause: held grid released before rollback state is captured
- confidence: sure

## Dropping a mix during booking cancellation can skip the next mix's cancellation
- where: src/engine/history/seek/seek.ts:471 (seekTo)
- scenario: Two mixes on a transport have future bookings when the transport seeks back. In the first mix's cancel callback, drop that mix. Dropping splices the live member array the seek is iterating. The second mix shifts into the first slot and its booker never hears about the seek, leaving its old future bookings in place.
- evidence: read
- severity: medium
- size: line
- cause: iteration over live members across reentrant callbacks
- confidence: sure

## Rewinding before the first setting.keep call retains the later fade behavior
- where: src/engine/history/seek/seek.ts:246 (restoreVoice)
- scenario: In the existing failing late-keep test, a voice has a 300 ms fade-in, its handle seeks at 100 ms, and its patch only calls setting.keep after 250 ms of elapsed time. After playing through 600 ms and seeking back to 150, the next probe at mix time 200 measures the fade from the handle seek because the voice still counts as keeping state. Straight playback at 200 counts the fade from the start.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/fold/weigh.ts, src/engine/mix/hosts.ts
- size: design
- cause: first keep is stored as an untimed voice flag
- confidence: sure

## Rewinding retains the longest stagger from subjects that have yet to be met
- where: src/engine/history/seek/seek.ts:246 (restoreVoice)
- scenario: The stored-history run in test/values/motion/motion-edges.test.ts meets subjects with longer staggers after the times it later prepares and seeks to. Restoring the voice and its subject records retains the later maximum stagger. The mix can stay active waiting for those subjects where its straight-play counterpart was already inert.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: design
- cause: voice end uses a future maximum stagger
- confidence: sure

## A throwing reduce callback leaves the current frame missing after a backward seek
- where: src/engine/history/seek/seek.ts:455 (seekTo)
- scenario: Sync at 0, 100 and 200 with a reduce callback that succeeds, then make it throw while seeking back to 100. The rewind has already discarded the 200 frame when it asks reduce. Recovery asks the same callback again and throws before ticking a replacement frame. After reduce starts succeeding again, a forward seek dereferences the missing current frame at before.end instead of working.
- evidence: read
- severity: medium
- size: function
- cause: rewind recovery repeats a failing callback before installing a frame
- confidence: sure

## A follower's first input after a rewind is applied over time before the landing
- where: src/engine/history/seek/seek.ts:116 (restore)
- scenario: In test/follower-seek.test.ts, play a lag or slew weight with a 150 ms rise and then seek back between copies to frame 44. Set the input from 0 to 1 immediately and sync once without probing at the landing. The restored follower advances from the old copy using the new input for the entire gap, so it rises farther than in a single frame of straight playback.
- evidence: read
- severity: medium
- size: design
- cause: restored follower lacks the input changes between its snapshot and the next read
- confidence: sure

## Files read

src/engine/history/seek/effects.ts
src/engine/history/seek/entry.ts
src/engine/history/seek/leaps.ts
src/engine/history/seek/seek.ts

<!-- done: 9 findings, files read: 4 -->
