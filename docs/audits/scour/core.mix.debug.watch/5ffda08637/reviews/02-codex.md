## Pre-sync reads retain every distinct primitive subject for the life of the mix
- where: src/engine/mix/debug/early-reads.ts:20 (readEarly)
- scenario: A mix used to sample batches before its clock starts reads successive string or numeric row IDs. Every distinct ID remains in a strong set even if the host drops all those rows and later starts syncing. The debug bookkeeping needs a lifecycle or retention policy for primitive IDs.
- evidence: read
- severity: low
- fix: src/engine/mix/probe.ts, src/engine/lanes/pull/pull.ts, src/engine/mix/debug/watch.ts
- size: design
- cause: unbounded strong set of primitive subjects
- confidence: sure

## Watched pull rereads column getters after the host pull completes
- where: src/engine/mix/debug/tap.ts:144 (tap)
- scenario: A host passes { get x() { return nextBuffer(); } } where each access yields a different Float64Array. The pull writes into the first buffer and the watcher gets a copy of the second. A getter that throws on the second access makes a previously successful host pull throw while watched.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: snapshots use fresh property reads instead of resolved columns
- confidence: sure

## Watched pull rereads array slots and can report different subjects than it sampled
- where: src/engine/mix/debug/tap.ts:151 (tap)
- scenario: Before the first sync, pull a one-slot array whose index getter yields A on the first access and B thereafter. The pull folds A, but the watcher reports B beside A's output and adds B to its recent subjects. It should record the subject the pull actually folded.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: post-pull pass over the original array
- confidence: sure

## Watched drains keep the host's mutable tag array in their records
- where: src/engine/mix/debug/tap.ts:160 (tap)
- scenario: Cue with a mutable tags array, drain a sent event, and change the array before the next sync. The watcher sees the changed tags instead of the tags at drain time. A watcher that receives the original frame can also mutate tags shared with the voice and affect later tag-filtered drains.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: shallow snapshot aliases the event's tags
- confidence: sure

## A backward seek keeps reads from the frame it discarded
- where: src/engine/mix/debug/tap.ts:208 (recent)
- scenario: Probe A while watching at frame 11, then use a hold to seek back to frame 5. The seek cuts frame 11 and creates frame 12. The distance test still lists A as a read from the preceding frame even though that frame was discarded.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts
- size: function
- cause: sequence proximity ignores the seek's history cut
- confidence: sure

## A dropped watched mix keeps stale subject references
- where: src/engine/mix/debug/tap.ts:69 (ageEach)
- scenario: On a shared transport, watch one mix and probe temporary object subjects, then drop that mix and retain its registry entry. Later syncs flush its pending frame but age only current members, so its recent-read sets keep those objects indefinitely while the watch remains. Recent-read retention should end when the reads age out.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: aging skips detached taps
- confidence: sure

## Registry listeners can receive additions out of order across loaded copies
- where: src/engine/mix/debug/watch.ts:81 (tell)
- scenario: Load two copies and let the first registry listener create a mix with copy A while copy B is announcing an addition. Copy A delivers its add immediately to later listeners, before they have heard the earlier add from B. The shared registry should deliver nested changes after every listener hears the original change.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: notification queue lives in each module instance
- confidence: sure

## A watcher can free a hold and the interrupted step still moves the clock
- where: src/engine/mix/debug/hold.ts:185 (step)
- scenario: Probe with a watcher installed, then call hold.step(16). The watcher calls free() when it receives the flushed frame. After free returns, stepBy still syncs the transport using the old hold's line and consumes the rebase set by free. The analogous seek path also runs after free. The host should retain control once the callback releases the hold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hold liveness checked only before invoking watchers
- confidence: sure

## Stepping across a recorded rate change advances the wrong amount of mix time
- where: src/engine/mix/debug/hold.ts:124 (stepBy)
- scenario: Play at rate 1, set rate 2 at mix time 50, and continue past mix time 100. Hold and seek to 0, then step(100). The step inverts the pre-change rate to choose a 100 ms host advance. Sync replays the rate change halfway through and evaluates the rest at rate 2, reaching mix time 150 instead of 100.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/ahead.ts
- size: function
- cause: inverts current pace before replay changes it
- confidence: sure

## A clock change waiting before the hold can run after later changes
- where: src/engine/mix/debug/hold.ts:56 (later)
- scenario: Sync an empty mix and read inert so it sleeps. Set rate to 2, which already waits in the transport for that sleep to end. Take a hold, set rate to 3, then sync during the hold. The sync consumes the earlier sleeping rate and the patched ramp enqueues it behind rate 3. Free runs the two in the wrong order, leaving rate 2.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: pending pre-hold ramp is routed into the end of the hold queue
- confidence: sure

## Queued seeks to prepared frames lose their time fallback
- where: src/engine/mix/debug/hold.ts:80 (pin)
- scenario: Prepare a paged frame, then queue a host seek to it while held. Since it was only prepared, pin stores its frame number alone. Have the debugger seek to that frame and then seek farther back, truncating it. Free attempts the missing number and reports an asynchronous error instead of seeking to the original frame's mix time.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: frame time captured only for resident frames
- confidence: sure

## A paused hold with a booker accumulates unbounded history frames
- where: src/engine/mix/debug/hold.ts:137 (held.sync)
- scenario: Install a booker on a history-enabled mix and keep the host syncing at animation-frame cadence while a debugger hold stays paused. Every sync uses the same synthetic host time. The transport's idle-held guard makes a new frame whenever a booker exists, while history cannot shed frames by mix time or synthetic host time because both remain fixed.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/frames.ts
- size: design
- cause: paused synthetic time defeats retention when idle-frame suppression is bypassed
- confidence: sure

## Two copies of blits can hold the same shared transport simultaneously
- where: src/engine/mix/debug/tap.ts:25 (ctlOf)
- scenario: Make a transport and one mix using copy A, and join a mix made by copy B to that transport. Hold it from A's entry, then from B's. Each copy has its own control record so the second hold succeeds and replaces the first sync wrapper. Freeing A first then B can restore A's already-freed sync wrapper, leaving future host syncs routed through that hold.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts, src/engine/mix/debug/watch.ts
- size: design
- cause: transport method ownership tracked in per-copy weak maps
- confidence: sure

## A host seek begins a new frame without delivering the previous watched frame
- where: src/engine/mix/debug/tap.ts:37 (fit)
- scenario: Watch a mix with taped history, sync and probe, then call the host's mix.seek directly and stop watching. The seek starts a new frame, but only sync and hold operations flush the read frame. Stopping after the seek discards the undelivered frame, even though the watcher was active when the next frame began.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/entry.ts, src/engine/mix/debug/hold.ts
- size: function
- cause: flush is absent from the ordinary seek entry point
- confidence: sure

## Registry-provided history loses its provenance across copies
- where: src/engine/mix/debug/watch.ts:143 (register)
- scenario: Set the shared registry's default history, create a transport through copy A, and join a mix from copy B. The mix inherits the registry's history but reports history.added as false because B checks a different weak set from the one A marked.
- evidence: read
- severity: low
- fix:
- size: design
- cause: default-history provenance is stored per copy
- confidence: sure

## Reading a dropped mix mutates its live subject records
- where: src/engine/mix/debug/watch.ts:171 (register)
- scenario: Drop a synced mix from its shared transport and inspect a previously unknown subject at the drop time with entry.read. The fallback calls the real probe on the mix, which creates a subject chain and stores a last pose. The debugger's read changes entry.knows for that subject and can leave state on the original mix if a seek restores it. The read should isolate its state as a projection does.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: debugger read falls back to a live probe
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 16 findings, files read: 4 -->
