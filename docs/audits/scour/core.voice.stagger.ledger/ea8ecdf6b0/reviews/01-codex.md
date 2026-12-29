## A failed forward seek can turn a trace reservation into a lasting answer
- where: src/engine/voice/stagger/staggers.ts:455 (save)
- scenario: On a mix with history, ask timing for an unprobed subject of a function patch with velocity. Seek forward through a recorded Mix.call that uses the handle's read with an explicit voice time, then through a later tape call that throws. The handle read adopts the timing reservation via delayAhead with hold=true. The seek restores the saved reservation map, but retainReservation deleted trace on the same entry object in that map. The reservation now survives history pruning and supplies the old delay on a later first meeting, even though the operation that adopted it was rolled back.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/staggers.ts
- size: function
- cause: snapshot aliases mutable reservation flags
- confidence: sure

## Replaying a drop can spend a first stagger answer from a later paused frame
- where: src/engine/voice/stagger/staggers.ts:331 (leave)
- scenario: With tape history and rate 0, meet subject B to create the voice journal, drop as-yet-unmet subject A, then meet A for the first time in a later sync at the same mix time. The live drop writes no leaving for A because it never met A. Seek back before the drop and replay it. Mix.drop visits the unnamed voice even for an unheld subject, and leave consumes A's only queued answer because its sampled time equals the drop's. The next probe asks stagger again instead of replaying the first answer. At rate 1 the same drop also eats the first answer if a subsequent drop recorded a leaving, because leave unconditionally spends through the first queued leaving.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/staggers.ts
- size: function
- cause: departure cutoff ignores tape place and frame
- confidence: sure

## A coarse sample grid can expire stagger history from the current frame
- where: src/engine/voice/stagger/staggers.ts:556 (prune)
- scenario: Use a 1,000 ms sample grid and 100 ms of history. First probe A on an unnamed staggered voice at transport time 150 ms, while the mix samples 0 ms. Probe B in that frame or advance to the next frame. A's entry has at=0, so it is pruned against the transport's cutoff above 0 even though the frame in which A first met the voice is still in history. Seek to a retained frame just before the meeting and probe A again. The replay calls stagger again and can get a different delay.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/staggers.ts, src/engine/voice/stagger/delay.ts, src/engine/history/history.ts
- size: design
- cause: expiry compares sampled time with a transport time cutoff
- confidence: sure

## A finished voice can retain all its unspent timing reservations without history
- where: src/engine/voice/stagger/delay.ts:137 (delayAhead)
- scenario: Without history, cue a finite unnamed staggered voice, ask timing for a list of string subject IDs before the first sync, then play the voice to completion without probing those IDs. Keep the handle to inspect its state. The handle still references the voice, so the reserved WeakMap still has a live key and its Store retains all the string IDs and delays. Voice release clears journal reservations but has no hook to delete these history-free ones.
- evidence: read
- severity: low
- fix: src/engine/voice/stagger/delay.ts, src/engine/voice/gone/release.ts
- size: function
- cause: teardown omits standalone reservations
- confidence: sure

## A nested timing read can reserve one stagger while the outer read returns another
- where: src/engine/voice/stagger/delay.ts:114 (delayAhead)
- scenario: Before the first sync, call timing for A. In stagger, use a guard and ask timing for A once to compute or inspect its timing, returning 20 on the nested call and 40 on the outer call. Both calls request a reservation. The inner timing reports 20, but the outer call checks only for a standing record and overwrites the reservation with 40, so the first probe contradicts the inner timing. Once an inner read has kept the answer for the same meeting, both reads and the meeting should use it.
- evidence: read
- severity: low
- fix: src/engine/voice/stagger/delay.ts
- size: function
- cause: post-callback check misses a newly reserved answer
- confidence: sure

## Stagger history grows while a paused mix evicts frames from inside its window
- where: src/engine/voice/stagger/staggers.ts:550 (prune)
- scenario: Run a mix with history for more than one frame, pause it at a later mix time, then keep syncing while probing and dropping changing subject IDs on an unnamed staggered voice. Frames.push sheds old frames from inside the paused run, leaving the earlier distinct-time frame at the front. The journal checks only the unchanged time cutoff and that front frame's sequence. Entries from every evicted paused frame remain counted and retain their subjects indefinitely while the mix stays paused.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/staggers.ts, src/engine/voice/stagger/ledger.ts, src/engine/voice/stagger/delay.ts, src/engine/history/history.ts
- size: design
- cause: journal expiry cannot see gaps in retained frames
- confidence: sure

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/ledger.ts
src/engine/voice/stagger/staggers.ts

<!-- done: 6 findings, files read: 4 -->
