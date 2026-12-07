## A watched pull can throw after successfully writing its columns
- where: src/engine/mix/debug/tap.ts:133 (tap)
- scenario: Pass a column object whose enumerable getter supplies the current Float64Array on its first access and throws if read again. The ordinary pull reads that getter once and fills the array. With a watcher attached, Object.entries invokes it again and the host's pull throws after writing its output. If a second access returns a different buffer, the watcher instead receives data from a buffer the pull never wrote.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: rereading column properties instead of capturing the outputs used by pull
- confidence: sure

## A watched pull rereads array subjects after the pull finishes
- where: src/engine/mix/debug/tap.ts:139 (tap)
- scenario: Pull from a one-element array and have a sampling callback replace its first entry after the pull has selected that subject. The columns describe the original subject, but the reported subject and the entry in recent reads are the replacement. The recorded subjects should identify the subjects actually sampled.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts, src/engine/lanes/pull/columns.ts
- size: design
- cause: capturing subjects from the caller's mutable array after sampling
- confidence: sure

## A watcher subscribed to a dropped mix never receives its reads on the next sync
- where: src/engine/mix/debug/tap.ts:59 (flushEach)
- scenario: Drop a mix from a transport, use its still-open registry entry to watch it, then probe the mix at its stopped time. The probe wrapper buffers the read and the watch installs a transport sync wrapper, but subsequent transport syncs never flush the dropped mix. Thus ordinary reads on a dropped mix are silently lost to the watcher and can accumulate in the pending frame until another read after a sequence change or an unsubscribe.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: design
- cause: flushing only current transport members while accepting watches on dropped mixes
- confidence: sure

## Registry events can arrive out of order across copies of blits
- where: src/engine/mix/debug/watch.ts:76 (tell)
- scenario: Load two copies and register two listeners with their shared registry. When the first listener receives an add from copy A, have it create a mix through copy B. Copy B has its own telling flag and dispatches the second add immediately, so the second listener hears the higher ID before the lower ID. If the callback closes a mix from B instead, the second listener likewise sees the resulting gone before the add that triggered it. Nested changes should wait until all listeners have received the current change.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: dispatch queue and reentrancy flag are local to each copy
- confidence: sure

## A paused hold grows in-memory frame history on every host sync
- where: src/engine/mix/debug/hold.ts:146 (hold)
- scenario: Take a rate-zero hold on a synced mix with finite history while an application continues calling sync on every animation frame. Each call syncs at the same synthetic timestamp. The underlying clock still appends a frame, but both its mix time and internal host time stay fixed, so neither the normal history cutoff nor the cutoff for repeated frames at the same mix time can remove them. A long pause should keep bounded history.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/frames.ts
- size: design
- cause: repeated paused syncs generate frames without advancing either retention clock
- confidence: sure

## A step can overshoot its requested duration when a recorded rate changes
- where: src/engine/mix/debug/hold.ts:132 (stepBy)
- scenario: Run a taped mix at rate 1 from 0 to 100, change the rate to 2 there, and sync on to 200. Take a hold and seek back to 50, before the rate change. Stepping by 100 chooses the host time for mix time 150 at rate 1, then the sync replays the rate change at 100 and reaches mix time 200 instead. The hold should land at mix time 150.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/history/tape/ahead.ts
- size: design
- cause: computing the step's host endpoint before replaying clock changes
- confidence: sure

## A watcher can free a hold and the pending step or seek still moves the clock
- where: src/engine/mix/debug/hold.ts:183 (hold)
- scenario: Watch a mix with a buffered probe and have the watcher free the hold when it receives that frame. Calling the hold's seek or step checks that it is live, then flushes the frame and runs the clock operation after the watcher has returned control to the host. The stale operation should have no effect once the hold is freed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: checking the hold's lifetime only before invoking watcher callbacks
- confidence: sure

## A held mix delays errors for a negative rate that requires history
- where: src/engine/mix/debug/hold.ts:99 (hold)
- scenario: Take a hold on a synced mix with no history or tape and set the mix's own rate to -1. An ordinary rate write throws immediately, allowing the host to catch the error. The held wrapper queues the invalid request, then free reports it as an asynchronous error after the original caller has returned.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: validating the ramp's numeric arguments without checking reverse-playback prerequisites
- confidence: sure

## An unprepared paged frame seek fails after the hold is freed instead of at the call
- where: src/engine/mix/debug/hold.ts:77 (pin)
- scenario: With a paged, taped history, let a known frame fall out of memory. Without preparing it, take a hold and ask the host mix to seek to that frame number. Without the hold, coverFrame immediately asks for prepare. With the hold, seekableFrame only checks that the frame could be paged, so the host gets no error until free raises it asynchronously.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: validating possible page reach instead of the availability of the requested frame
- confidence: sure

## A reentrant watcher read can deliver the same frame on two successive syncs
- where: src/engine/mix/debug/tap.ts:263 (flush)
- scenario: Buffer a probe at frame F. From the watcher receiving F at the next sync, probe the same mix once. The clock has not advanced and flush has cleared the old buffer, so the probe creates a second buffer tagged F. The subsequent sync delivers F again even though both reads took place before a new frame began. The watch should deliver each frame once.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: clearing the frame and notifying watchers before advancing its clock
- confidence: sure

## A live Mix.call callback can change the clock during a hold
- where: src/engine/mix/debug/hold.ts:57 (later)
- scenario: Take a hold and have the host group an ordinary rate change in mix.call('speed', () => { mix.rate = 2 }). Mix.call sets the calling flag while executing its callback, so the held wrapper immediately applies the rate instead of waiting for free. Holding should defer a live host clock call even when the caller groups it with other work.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: treating a live grouped host call as a replayed call
- confidence: sure

## A forward drive can lose its rate during held playback
- where: src/engine/mix/debug/hold.ts:102 (hold)
- scenario: With taped history, run backward, then set a steady forward rate of 2 while there are recorded calls ahead and take a hold. Play the hold at rate 1 until the drive catches up with the tape. When driven clears the drive and calls ramp to transfer the rate to the ordinary clock, the hold queues the transfer as if the host had requested it. Further held syncs use the underlying rate, for example 1, until free. Playback should keep the rate of 2 when the drive ends.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: function
- cause: sharing the host rate interception path with the drive's internal rate handoff
- confidence: sure

## Suppressing a held call can overwrite a future tape entry's stamp
- where: src/engine/mix/debug/hold.ts:92 (hold)
- scenario: Record call A at host time 0, sync again at 0, and record call B in the new frame. B's stamp is the next representable value above A's. Under a hold, seek back to the frame ending with A and make a host call after probing there. The recorder mints the same stamp pair as B and replaces its metadata before the hold drops the recordEntry call. B remains on the tape, but replay uses the rejected call's frame and before-or-after-read metadata for B.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: function
- cause: intercepting the tape write after mutating the stamp index
- confidence: sure

## A probe can be reported in a frame that started after it sampled
- where: src/engine/mix/debug/tap.ts:121 (tap)
- scenario: Probe at 100, seek to 50 directly, and probe again. The second probe samples at 50, then readyFrame flushes the pending frame from 100. If the watcher seeks to 75 while handling that frame, readyFrame uses the latest sequence and time and stores the pose sampled at 50 under the frame at 75. The recorded read should retain the frame it sampled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: resolving frame identity after a callback can move the clock
- confidence: sure

## A hold cannot step a mix the host has paused at rate zero
- where: src/engine/mix/debug/hold.ts:133 (stepBy)
- scenario: On a taped mix, sync at a positive time, set the mix's own rate to 0, and take a hold. Calling step(16) throws because the rate-zero clock has no host timestamp for a later mix time. Hold.step promises a move of 16 ms of mix time, which is supported by a hold seek even on this paused clock.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: requiring a finite host-time inverse for a mix-time step
- confidence: sure

## Files read

src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 15 findings, files read: 3 -->
