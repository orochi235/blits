## Freeing a paused hold can leave a shared transport's wake listeners asleep
- where: src/engine/mix/debug/hold.ts:262 (free)
- scenario: A host schedules a shared, gridded transport from its onWake listener by asking next() and setting a timer for the answer. Taking a paused hold notifies the listener, which sees Infinity and cancels its timer. Free the hold before any further sync. The transport still has its wake flag set from taking the hold, so free's notification and the notifications forwarded by the member wakes are suppressed. The host never learns that it needs to schedule a sync again.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/hold.ts
- size: line
- cause: wake coalescing survives the change of clock ownership
- confidence: sure

## Release callbacks compute frame deadlines on the retired hold
- where: src/engine/mix/debug/hold.ts:251 (free)
- scenario: On a running gridded mix with taped history, take a paused hold, call the host's seek to queue a seek, then free the hold. An onSeek listener that asks mix.next() with the latest host timestamp sees Infinity for a future grid boundary because the released hold still translates deadlines at rate zero. A sync from the same callback advances on the real host clock because Ctl.sync already sees the hold as inactive.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: line
- cause: deadline lookup still uses an inactive hold
- confidence: sure

## Files read

src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts

<!-- done: 2 findings, files read: 2 -->
