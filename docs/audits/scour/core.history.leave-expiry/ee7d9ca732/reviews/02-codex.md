## A failed send-page write loses the counts of an earlier subject life on retry

- where: src/engine/history/sent-pages.ts:48 (pageSent)
- scenario: Probe a sending stateful patch, drop its subject, and probe it again in the same frame so both lives send in that frame. Keep the second life active until the first leaving pages, which saves the first life's count and puts a copy in the second life's log. Later drop the second life and let its leaving expire with a store whose next page call throws before writing. The failed attempt deletes the first life's copy from the second log. When paging retries, the second life's row replaces the first life's row under the shared frame key, so restoring the first life loses its recorded send count. A failed write should leave the carryover available for retry.
- evidence: read
- severity: medium
- fix: src/engine/history/leave-expiry.ts, src/engine/voice/gone/revive.ts
- size: design
- cause: send-log carryover consumed before the store accepts the batch
- confidence: sure

## A paused mix with no work keeps leavings whose frames have expired

- where: src/engine/history/leave-expiry.ts:56 (expireLeavings)
- scenario: Use the paused paging test's probe-and-drop sequence, then stop probing and dropping while continuing syncs at rate zero. Leave a live voice in the mix with no anchors, pins, or other work to land. The transport advances its held-frame window on host time, but the idle member skips move and never calls expireLeavings. The last batch of dropped subjects and their records can stay reachable indefinitely after their frames expire. The idle held-frame path should expire those leavings too.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts, src/engine/mix/move.ts
- size: function
- cause: leaving expiry runs only when the member moves
- confidence: sure

## Packing keeps separately breaks shared state across nested keep owners

- where: src/engine/history/pack.ts:70 (packHeld)
- scenario: In a patch, use setting.keep for a counter and a second keep whose initializer calls the counter's keep and returns a wrapper holding that same counter. Increment the counter through the first owner and read it through the wrapper. Live they share the counter. After paging and restoring the record, the two saved entries contain separate counters, and the wrapper no longer sees increments through the first owner. Restoring one record should preserve sharing between its kept values while repeated restores each get independent state.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: packing and unpacking clone each keep entry independently
- confidence: sure

## An edit after a historical cut can change the bounds of an earlier glide

- where: src/engine/history/then.ts:35 (sampleThen)
- scenario: Cue a glide with reflecting bounds read from its subject, push it while the subject's upper bound is 100, and probe a frame after the glide reflects. Later resize the subject so its upper bound is 200, then set the glide's position and probe to commit that edit. Project back to the recorded frame after the reflection. Excluding the later set makes sampleThen rebuild the earlier push from the initial stretch. Applying that push calls the bounds function again and uses 200, so the historical projection can miss the reflection that the original push recorded with bound 100.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/chain.ts
- size: function
- cause: the historical sampler re-releases retained stretches after filtering
- confidence: sure

## Files read

src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/sent-pages.ts
src/engine/history/then.ts

<!-- done: 4 findings, files read: 4 -->
