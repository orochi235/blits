## Stopping the last watcher during delivery can seed stale timestamps for a later watch
- where: src/engine/mix/debug/tap.ts:49 (fit)
- scenario: Watch and probe a mix, then stop the only subscription from its callback on sync(100) → stopping removes the sync wrapper and clears its timestamp, but the wrapper still on the stack writes 100 back. Sync the unwatched mix at 200, subscribe again, and probe before the next sync → the frame reports 100 where the sync that produced it was at 200.
- evidence: read
- severity: medium
- size: function
- cause: in-flight wrapper writes to the controller after teardown
- confidence: sure

## Reads inside a sync's booker callback expire one frame early
- where: src/engine/mix/debug/tap.ts:62 (fit), src/engine/mix/debug/tap.ts:292 (recordFrame)
- scenario: A watched mix's booking take callback probes a subject during the sync at 100, after the mix has moved to 100. The host does not read that subject again. At the next sync at 116, subjects() already omits it → the callback read the frame at 100, so it should still appear as a read from the previous frame. Its recorded frame already has the new mix sequence, but its subject is put in the preceding frame's age bucket.
- evidence: read
- severity: medium
- size: design
- cause: watched-read age advances after callbacks that read the new frame
- confidence: sure

## A failed first held sync seeds the clock for later successful syncs
- where: src/engine/mix/debug/hold.ts:228 (hold)
- scenario: Take a paused hold before the mix's first sync. Its reduce callback throws on the sync at 100, then succeeds on the next sync at 116. The transport rolls back its host clock and remains unstarted after the throw, but the hold leaves its virtual timestamp initialized to 100. The successful sync starts the clock at 100 → it should start at 116, the first sync that actually started the transport.
- evidence: read
- severity: medium
- size: function
- cause: held timestamp committed before the clock advance succeeds
- confidence: sure

## A pending frame watcher can change an in-flight held seek's selector
- where: src/engine/mix/debug/hold.ts:263 (hold)
- scenario: Keep an ordinary mutable frame selector object, set it to the number of an earlier retained frame, and call hold.seek(selector) with a watched read pending. The watcher reuses the selector for another retained frame while the pending read is delivered. The hold seeks to that second frame → the call should use the frame it accepted before delivery, as the deferred host seek path does.
- evidence: read
- severity: low
- size: line
- cause: mutable selector reread after a listener runs
- confidence: sure

## A transport sync callback bound before a hold keeps advancing the paused clock
- where: src/engine/mix/debug/tap.ts:44 (fit)
- scenario: Give a driver transport.sync.bind(transport) before opening the debugger, as the transport setup in apps/playground/test/groups-compile.test.ts does with its saved sync. Take a hold at rate 0, then let the driver send the next timestamp through its saved callback → the original sync advances the transport because only subsequent property lookups find the hold wrapper.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: hold dispatch depends on replacing the public method
- confidence: sure

## Starting a watch bypasses an existing transport sync wrapper
- where: src/engine/mix/debug/tap.ts:53 (fit)
- scenario: Use the setup in apps/playground/test/groups-compile.test.ts, which wraps transport.sync to update the host clock used by the booker before forwarding. Watch a mix on that transport and call transport.sync with a new timestamp → the watcher wrapper calls syncChecked directly, so the booker sees the old external clock. An observational watch should preserve the driver's clock update.
- evidence: read
- severity: medium
- size: design
- cause: watch installation replaces the prior dispatch path
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 6 findings, files read: 4 -->
