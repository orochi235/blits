## A second copy of blits can silence a watch on a shared transport
- where: src/engine/mix/debug/tap.ts:25 (ctlOf)
- scenario: Make a transport and a watched mix with one copy of blits, then put a second copy's mix on that transport and watch it after the first mix has probed. The second copy replaces the transport's existing sync wrapper with one that calls the prototype and consults only its own tap map. The next sync delivers the second copy's frames but strands the first copy's pending frame. Stopping the watches in installation order can also restore a stale wrapper.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts, src/engine/mix/debug/watch.ts
- size: design
- cause: per-copy control and tap maps manage the same transport method
- confidence: sure

## A dropped mix can report a history reach later than its stopping time
- where: src/engine/mix/debug/watch.ts:144 (register, reach getter)
- scenario: Give a shared transport 100 ms of history, drop one mix at time 100, and sync the other mix to time 300. The dropped entry reports reach 200 even though its now is 100 and its pose at 100 remains readable through the same entry. The lower bound of the readable interval should be at most 100.
- evidence: read
- severity: medium
- size: line
- cause: dropped history entries use the advancing transport window without a stopping-time bound
- confidence: sure

## A held empty transport rejects valid backward clock seeks
- where: src/engine/mix/debug/hold.ts:100 (pin)
- scenario: Sync a history-free shared transport at 100, take a hold through its only mix, and drop the mix. The hold stays active. A host call to transport.seek(50) now throws from seekable because 50 precedes born. The same seek is valid on an unheld empty transport, and while held it should be accepted and deferred until free. Using the hold's own seek(50) already takes the empty-clock path.
- evidence: read
- severity: low
- size: function
- cause: pin ignores the clock-only result of checkSeek
- confidence: sure

## A host clock call from onWake can bypass the hold during a debugger seek
- where: src/engine/mix/debug/hold.ts:54 (seekHeld and defer)
- scenario: Take a hold on a synced taped mix, then add an onWake listener that sets the mix rate to 2. When a debugger seek stirs the mix and releases its deferred wake in seekUntold, the hold's quiet flag remains set. The listener's host rate write executes immediately, so the hold's subsequent playback sees rate 2 before free. Host clock writes from this callback should queue just as writes from onSeek do.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/entry.ts, src/engine/mix/debug/hold.ts
- size: design
- cause: the seek hush encloses host wake dispatch
- confidence: sure

## A sync from a deferred seek listener can consume the release rebase on the held clock
- where: src/engine/mix/debug/hold.ts:253 (free)
- scenario: Sync a taped mix to host time 100, hold it paused, and sync the host to 200. Queue mix.seek(50) and have an onSeek listener sync at host time 200. Free rebases and runs the queued seek before clearing the held sync route. The listener's sync still uses held time 100 and consumes the rebase there. A subsequent ordinary sync at 216 then advances by about 116 ms instead of the 16 ms since the listener synced.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: function
- cause: a hold marked freed remains the active sync target during deferred callbacks
- confidence: sure

## Dropping a subject leaves its pre-sync read record behind
- where: src/engine/mix/debug/early-reads.ts:13 (readEarly)
- scenario: Probe a string-keyed subject before the first sync and then drop that subject. An unwatched entry still reports knows for the dropped key via wasReadEarly even though drop removed its other subject state. Repeating probe and drop for distinct string keys retains all the dropped keys in the early-read set for the mix's lifetime. A subject read only after the first sync loses its chain record on drop.
- evidence: read
- severity: low
- fix: src/engine/voice/drop.ts
- size: function
- cause: the early-read cache has no subject removal path
- confidence: sure

## Stepping across the host boundary of a taped jump can overshoot the requested mix time
- where: src/engine/mix/debug/hold.ts:171 (stepBy)
- scenario: Use a taped transport with seek set to jump, sync at 0, 50, and 100, then make a host seek to 1000 that records a jump at the host-time boundary near 100. Take a hold, seek back to 50, and step by 100. The next stamp's mix time of 1000 fails the boundary branch's at <= target check. The fallback still syncs through host time 150, where normal replay sees the jump's host boundary as due and applies it. The step ends beyond 150 instead of stopping at that mix time with the jump still ahead.
- evidence: read
- severity: medium
- size: function
- cause: fallback sync crosses tape boundaries rejected by the step's mix-time check
- confidence: sure

## A prepared page can be seekable below the advertised hold reach
- where: src/engine/mix/debug/hold.ts:16 (reachOf)
- scenario: With a tape and store, sync at 0, 20, 500 and 1000 with a 100 ms history window. Prepare time 20 and take a hold. Hold.seek(20) can use the prepared page immediately, but Hold.reach still reports the later in-memory floor. A scrubber that uses reach as its minimum bars the caller from the prepared time.
- evidence: read
- severity: low
- size: function
- cause: reach calculation ignores a loaded page
- confidence: sure

## An impossible step delivers the watched frame before any new frame begins
- where: src/engine/mix/debug/hold.ts:243 (step)
- scenario: Stop the underlying mix with rate 0 on a mix without a tape, take a hold, and probe a watched subject. A positive Hold.step flushes the frame before stepBy discovers that the mix clock cannot advance and throws. Probing again and then syncing delivers a second partial record for what was still the original frame. The failed step should leave the pending frame intact.
- evidence: read
- severity: low
- size: function
- cause: step delivers pending reads before testing whether the operation can begin
- confidence: sure

## Watched drain records keep a live alias to the event tags
- where: src/engine/mix/debug/tap.ts:171 (tap, drain wrapper)
- scenario: Cue a sending patch with a mutable string array as its tags, probe and drain the event, then change the array before the next sync. The watched frame shows the new tags even though the host drained the event before the edit. The watcher record should snapshot the drained tags along with the other fields while retaining the event payload's identity.
- evidence: read
- severity: low
- size: line
- cause: the drain wrapper shallow-copies records but leaves their tag arrays shared
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 10 findings, files read: 4 -->
