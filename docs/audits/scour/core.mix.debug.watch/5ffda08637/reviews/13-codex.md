## Watching drops reads after a callback seeks back to the frame being delivered
- where: src/engine/mix/debug/tap.ts:288 (recordFrame)
- scenario: Watch a mix with a tape, then probe a subject after syncing. On delivery of that frame, have the watcher advance the mix with a sync, seek back to the delivered frame by number, and probe a second subject. The second probe is a fresh read after a successful clock move and seek, but it is silently discarded because the restored sequence number matches the delivery still on the stack. A subsequent sync should deliver the fresh read.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/frame.ts
- size: design
- cause: delivery guard identifies a frame visit by reusable history sequence
- confidence: sure

## Reads from a sync's booking callback expire one frame early
- where: src/engine/mix/debug/tap.ts:62 (fit)
- scenario: Watch a mix, probe subject A after sync 1, then probe subject B from a booker's take callback during sync 2. That callback runs after the new sequence has begun but before fit ages the transport, so B is stored in A's recency bucket. After sync 3 with no reads, subjects() drops B along with A even though B was read in the preceding frame.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: recency advances after new-frame callbacks
- confidence: sure

## Reacquiring a hold can replay the entire gap spent paused
- where: src/engine/mix/debug/hold.ts:54 (hold)
- scenario: Sync a watched mix at host time 100, hold it at rate 0, and keep syncing until host time 1000. Free and immediately reacquire the hold before the next host sync, then set the new hold's rate to 1. The next host sync at 1016 counts 916 ms because the new hold uses the synthetic transport timestamp 100 as its host baseline. Only 16 ms of host time has passed since the previous sync.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: function
- cause: hold initialization conflates synthetic and real host timestamps
- confidence: sure

## A failed first sync latches the paused hold's clock origin
- where: src/engine/mix/debug/hold.ts:222 (held.sync)
- scenario: Acquire a rate-0 hold before the first sync on a mix whose reduce callback throws once. Call sync(100), catch the error, then sync(116). The engine rolls back its host time when reduce throws before the mix moves, but the hold has already latched line=100. The next successful sync initializes the unsynced mix at 100 instead of seeding the hold's clock at 116.
- evidence: read
- severity: low
- fix:
- size: function
- cause: held clock origin is committed before the first move succeeds
- confidence: sure

## A mix dropped during a hold reports the synthetic timestamp for its last read
- where: src/engine/mix/debug/tap.ts:305 (recordFrame)
- scenario: Sync a shared transport at host time 100, hold it at rate 0, and sync it again at host time 116. Probe one watched member while it is attached. Drop another watched member before its first probe of this frame, then probe it. On the next sync, the attached member's record reports 116 and the dropped member's record reports 100, even though both reads are from the same host sync. The detached frame needs the actual host timestamp captured at drop, so later transport syncs cannot overwrite it either.
- evidence: read
- severity: low
- fix: src/engine/time/transport/joined.ts
- size: function
- cause: detached frame uses the stopped clock's synthetic host timestamp
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 5 findings, files read: 4 -->
