## A registry listener can run after its unsubscribe has returned
- where: src/engine/mix/debug/watch.ts:99 (tell)
- scenario: A debugger registers listener A before listener B. On a mix add, A tears down B and calls B's stop function. The dispatch snapshot still calls B for that add, after B's teardown.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: dispatch snapshot ignores removals
- confidence: sure

## A hold's playback rate is missing from the ticker's grid deadline
- where: src/engine/mix/debug/hold.ts:133 (hold)
- scenario: Put a mix with an active voice and a 100 ms grid on ticker(), hold it at rate 2, and sync at a cell boundary. The next cell becomes due 50 ms later in host time. The ticker asks Mix.next for the deadline, which uses the transport's unscaled clock and can sleep until 100 ms later. Its next actual sync then advances 200 ms and skips displaying the intervening cell.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts, src/engine/time/transport/transport.ts
- size: design
- cause: held clock conversion exists only on sync
- confidence: sure

## Changing between positive hold rates leaves a sleeping host on the old schedule
- where: src/engine/mix/debug/hold.ts:162 (hold)
- scenario: A ticker has a gridded mix on hold at rate 1 and has gone to sleep until the next cell. Change the hold rate to 2 before that wake. The setter only calls the wake path when crossing zero, so the sleeping host keeps its original wake even though the next cell is now due earlier. Hold documents that each change wakes a sleeping host.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wake gated on crossing zero
- confidence: sure

## Resubscribing after a failed sync reopens the frame already delivered
- where: src/engine/mix/debug/tap.ts:146 (deliveryOf)
- scenario: Two mixes share a transport. A debugger watches both. After a probe on the first, an ordinary next sync hands over its pending frame but then throws from a reduce callback before either mix moves. Stop and restart watching the first mix while the second is still watched. Probe the first again and retry the sync. Resubscribing cleared the handed marker even though the transport is still in the same visit, so the retry delivers another record for that visit. The frame rule closes a handed visit even when the sync that handed it over threw.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/frame.ts
- size: function
- cause: resubscription clears visit closure
- confidence: sure

## Starting a watch bypasses the host's existing probe, pull and drain wrappers
- where: src/engine/mix/debug/tap.ts:168 (tap)
- scenario: A host wraps mix.probe with a typed forwarding function that also updates its render diagnostics. Starting a watch saves that wrapper for later restoration but calls the prototype probe on every watched read. The host's diagnostics silently stop until the watch ends. Pull and drain also take their delegates from the prototype.
- evidence: read
- severity: medium
- fix: src/engine/mix/probe.ts
- size: design
- cause: delegates resolved from the prototype
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 5 findings, files read: 4 -->
