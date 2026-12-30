## Freeing a running hold can leave the host waiting for the held clock's deadline
- where: src/engine/mix/debug/hold.ts:262 (Hold.free)
- scenario: A host drives a shared transport with an active gridded mix and uses `transport.onWake` to reschedule from `transport.next`. After the last sync at a grid boundary, set the hold's rate to 0.5. The rate setter wakes the host, which schedules the next boundary at twice the normal interval. Free the hold before that sync, with no queued writes. The transport's wake flag is still set from the rate change, so `t.woke()` suppresses notification, and `still` is false, so the mix listeners are skipped too. The host keeps its old deadline even though freeing the hold changes the clock and requires the host's next sync to rebase.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: release reuses the wake flag for a different clock deadline
- confidence: sure

## Files read
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
<!-- done: 1 findings, files read: 2 -->
