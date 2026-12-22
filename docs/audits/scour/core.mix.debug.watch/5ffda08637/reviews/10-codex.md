## Hold.seek bypasses the prohibition on seeking inside Mix.call
- where: src/engine/mix/debug/hold.ts:245 (Hold.seek)
- scenario: With a held mix and tape, call hold.seek to an earlier valid time inside Mix.call's callback. The hold validates the destination and enters seekUntold while the host call is still open. Mix.seek rejects the same sequence before delivering watched frames because rewinding the tape inside an open call is prohibited.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/entry.ts
- size: function
- cause: hold path bypasses the seek entry guard
- confidence: sure

## A watched sync can deliver a frame from inside a callback where sync is forbidden
- where: src/engine/mix/debug/tap.ts:44 (fit)
- scenario: After the host has recorded a probe in a watched frame, a subsequent patch or channel callback calls mix.sync with a finite timestamp and catches the forbidden-write error. The wrapper flushes the frame and runs user watchers inside the read before the transport's sync rejects the call. The frame should remain pending for the next legitimate boundary.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: flush precedes sync's callback guard
- confidence: sure

## Watching a mix silently disables role-filtered probes
- where: src/engine/mix/debug/tap.ts:151 (tap)
- scenario: Run the role-filtered probe from test/engine/mix/role-silent.test.ts with a watcher attached. The wrapper drops the third argument, so the caller gets the full blend instead of the edge role and the roleWeights map is never updated.
- evidence: read
- severity: high
- fix: —
- size: line
- cause: probe options dropped by wrapper
- confidence: sure

## A held clock accepts writes from inside a read and applies them on release
- where: src/engine/mix/debug/hold.ts:134 (hold)
- scenario: With a shared transport held, a patch or weight callback calls transport.ramp(0, 100), transport.rebase(), transport.seek(validTime), or writes transport.grid. The wrappers enqueue these writes before the original methods can reject them inside a read, so free applies the forbidden changes later. The private mix seek wrapper has the same issue for mix.seek.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: deferral bypasses read mutation guards
- confidence: sure

## Hold.seek can change a mix while its patch is sampling
- where: src/engine/mix/debug/hold.ts:245 (Hold.seek)
- scenario: A patch or weight callback holding a debugger handle calls hold.seek with a reachable history time. The hold enters seekUntold, which rewinds and replays while the callback still has a live sampling stack on the same mix. The ordinary seek methods reject a seek from this context before changing anything.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: hold path bypasses the read mutation guard
- confidence: sure

## Host rate writes from onWake escape a held seek's queue
- where: src/engine/mix/debug/hold.ts:63 (seekHeld)
- scenario: Let a held mix finish a sync so it can be stirred again, then register an onWake listener that sets mix.rate to 0.5. Seek with the debugger handle. The seek stirs the mix and seekUntold calls unhush, which runs the listener while quiet is still true. The rate write changes the underlying clock immediately instead of waiting for free.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/entry.ts
- size: function
- cause: seek delivers wake callbacks inside the hold's internal bypass
- confidence: sure

## A freed hold keeps former transport members alive
- where: src/engine/mix/debug/hold.ts:301 (Hold.free)
- scenario: Hold a shared transport, drop a member from a transport without history, free the hold, and keep the handle to read its now or mixes. The handle retains the puts array, including swap's restoration closure that strongly references the dropped mix even though it was restored and is absent from the transport. Releasing the hold should release these restoration closures.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: restoration closures survive teardown
- confidence: sure

## Starting a watch changes when subjects read before the first sync stop being known
- where: src/engine/mix/debug/watch.ts:177 (register)
- scenario: Attach a watcher, pull an otherwise unused subject before the first sync, and sync once. The early-read record is cleared, but knows still finds the subject through subjectsOf and recentReads. The documented contract and the same sequence without a watcher both forget it at the first sync.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/tap.ts
- size: function
- cause: known subjects include watched reads from before first sync
- confidence: sure

## A dropped mix's watched reads use a sibling's advancing frame number
- where: src/engine/mix/debug/tap.ts:278 (recordFrame)
- scenario: Drop a watched mix at frame 2, continue syncing its shared transport, then probe the dropped mix. The watcher gets a record whose sampled time and timestamp belong to the stopped frame but whose seq belongs to the former transport's current frame. A debugger using seq to identify the sampled frame is sent to the sibling's later frame.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: frame identity comes from the former transport
- confidence: sure

## A queued numbered seek can fail on release even though its frame is still in memory
- where: src/engine/mix/debug/hold.ts:120 (pin)
- scenario: With 100 ms of history and no store, sync at 0 and 100, take a hold, and queue a host seek to the numbered frame at 0. Step the hold to 190 and free it. The earliest reachable time is now 90, but Frames.shed retains the frame at 0 as the anchor for seeks between 90 and 100. The identity check keeps the numbered selector, which fails reach validation and surfaces a deferred error. The queued seek should fall back to mix time 90.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: retained anchor frame treated as a reachable exact destination
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 10 findings, files read: 4 -->
