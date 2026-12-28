## Watching a mix bypasses and can discard host wrappers on its read methods
- where: src/engine/mix/debug/tap.ts:166 (tap)
- scenario: Apply the host wrapper pattern from the sync-wrapper test in test/engine/mix/debug/hold.test.ts to a mix's public probe method, for example to count reads. While watched, probe calls the prototype directly and the counter stops advancing. If the host instead installs its wrapper while watched, unsubscribing restores the earlier method over the host's wrapper, so subsequent calls lose it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: prototype calls and unconditional restoration
- confidence: sure

## A failed sync loses subsequent reads of the frame it left in place
- where: src/engine/mix/debug/tap.ts:41 (Ctl.frame)
- scenario: Use the throwing reduce option from failing() in test/engine/mix/debug/hold.test.ts on a solo mix. Sync successfully, probe while watched, then enable the failure and sync again. The pending frame is handed off before reduce throws. The transport restores its old time without beginning a visit, so a probe after catching the exception is discarded by recordFrame. The next successful sync cannot deliver that read.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: delivery committed before the next frame exists
- confidence: sure

## Failed hold acquisition silently drops clock writes made by a watcher
- where: src/engine/mix/debug/hold.ts:233 (hold)
- scenario: Extend the pending-rebase failure case in test/engine/mix/debug/hold.test.ts with a pending watched probe and a watcher that sets mix.rate to 0.5. Taking the hold installs deferral before flushing the probe, so the setter succeeds and queues the change. The book clock then throws during the rebase sync. Acquisition releases the hold and empties the queue, leaving the mix at rate 1 despite the accepted host write.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rollback clears accepted host calls
- confidence: sure

## Collecting the last listed mix after a drop can strand its transport in a hold
- where: src/engine/mix/debug/watch.ts:61 (registry)
- scenario: Hold the only mix on a shared transport without history, drop it, and release the mix and hold references while retaining the transport for reuse. Drop removes the transport's strong reference to the mix. When the registry sends gone on collection, it only removes the listing. The transport still owns the active hold. A new mix on it inherits the paused clock and taking a new hold throws, with the original handle no longer available to free it.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts
- size: design
- cause: collection skips hold teardown
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 4 findings, files read: 4 -->
