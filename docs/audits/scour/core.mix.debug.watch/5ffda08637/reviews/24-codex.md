## A failed hold acquisition discards clock calls made by a host callback
- where: src/engine/mix/debug/hold.ts:238 (hold)
- scenario: As in the pending-rebase failure test, sync a mix, install a booker, and request a rebase before taking a hold. In its next outside-clock callback, have the host set the mix rate to 2 before throwing. The synthetic sync runs the callback under the hold, so the rate write returns successfully and enters the queue. Acquisition throws and letGo empties that queue. The host can resume syncing, but its accepted rate write is gone. The failure path should give deferred host calls back when it gives the clock back.
- evidence: read
- severity: medium
- fix: test/engine/mix/debug/hold.test.ts
- size: function
- cause: acquisition rollback clears the host queue
- confidence: sure

## Watching a mix bypasses an existing host probe wrapper
- where: src/engine/mix/debug/tap.ts:168 (tap)
- scenario: Watch the mix used by packages/quarks/test/source.test.ts in "keeps a burst for the next write when a later emitter's probe throws", after that test installs its probe wrapper. The caller's expected error disappears and the emitter write proceeds because tap calls the prototype probe. The host's installed probe should continue to run while its results are watched.
- evidence: read
- severity: medium
- fix: test/engine/mix/debug/tap.test.ts
- size: function
- cause: tap delegates to the prototype instead of the installed probe
- confidence: sure

## Watched poses drop symbol-keyed data promised by the copy contract
- where: src/engine/mix/debug/tap.ts:186 (tap)
- scenario: Use the plain object channel value in test/engine/mix/debug/tap.test.ts's symbol-key test, which returns a record with an enumerable symbol field and a nested record with another. The host's probe returns both fields. The watch snapshot drops both, as the test currently expects, although docs/decisions.md and Cloned explicitly say plain record symbol keys survive the watch copy.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/frame.ts, src/engine/mix/debug/clone.ts, test/engine/mix/debug/tap.test.ts
- size: function
- cause: watch snapshot uses symbol-dropping clone mode
- confidence: sure

## Replacing the last watcher can hide a frame that began in its callback
- where: src/engine/mix/debug/tap.ts:335 (recordFrame)
- scenario: After sync(0) and a probe, let sync(100) deliver that pending frame to the sole watcher. In that callback, stop the watch, sync(50), subscribe its replacement, and probe. The nested sync advanced the mix with debug detached, so its visit still matches delivery.handed. The replacement's read is dropped and the sync at 100 has no frame at 50 to deliver. Only reads of the already-delivered frame at 0 should be closed out.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/frame.ts, test/engine/mix/debug/tap.test.ts
- size: function
- cause: visit counting stops mid-delivery when the last watcher leaves
- confidence: sure

## Registry dispatch calls a listener stopped earlier in the same notification
- where: src/engine/mix/debug/watch.ts:99 (tell)
- scenario: Subscribe A and then B with Registry.on. During the next mix's add notification, A tears down B and calls B's unsubscribe. The copied listener array still invokes B on the destroyed subscriber. The stop should take effect for the dispatch under way, as the listener rule in docs/decisions.md specifies.
- evidence: read
- severity: medium
- fix: test/engine/mix/debug/watch.test.ts
- size: line
- cause: registry dispatch does not recheck subscription membership
- confidence: sure

## A read ahead can sample on a different grid from the one sampledAt reports
- where: src/engine/mix/debug/watch.ts:170 (register)
- scenario: Use the taped clock from the grid seek test in test/engine/time/grid.test.ts. Start with no grid, set a 50 ms grid at 100, sync through 310, and seek back to 60. entry.sampledAt(230) returns 230 from the current grid timeline. entry.read(dot, 230) projects through the recorded grid change and samples the clock pose at 200. The two debugger queries should report the same sample time.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts, test/engine/mix/debug/watch.test.ts
- size: function
- cause: sampledAt bypasses projection of future taped grid writes
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 6 findings, files read: 4 -->
