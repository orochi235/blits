## A nested probe overwrites the outer step’s send cutoff
- where: src/engine/fold/contribution.ts:556 (tick)
- scenario: Adapt the existing seek/replay sender test by having its step probe a second subject that also has fixed steps due, immediately before sending. On replay after a seek to 32, a step first executed in the frame at 48 can legitimately send an event stamped before 32. The inner tick finishes by setting heldTo to sentTo (32), replacing the outer tick’s negative-infinity cutoff. The outer send is suppressed even though its step is new to this branch. The same reset exists at line 237 for an inner variable step.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: nested steps restore a global default instead of their caller’s cutoff
- confidence: sure

## A fixed step that throws after sending can send the same event again on retry
- where: src/engine/fold/contribution.ts:544 (tick)
- scenario: A fixed-step patch calls setting.send and then invokes a callback that throws once, such as a nested probe whose patch fails on its first call. The event has already entered the mix’s send queue, but the tick count and send log are only updated after the step returns. Catch the error and probe again. The same grid step runs and queues its event again. The failed attempt should leave no queued send for the retried step.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: send publication precedes successful step completion
- confidence: sure

## Capped seek restoration invents steps on frames that never sampled the subject
- where: src/engine/fold/contribution.ts:515 (tick)
- scenario: With lanes disabled, set stepMs to 10, maxDt to 20, and the snapshot interval to 200. Probe a subject whose state counts steps at time 0, sync every 10 ms, then first probe it again at 100. Its live state counts two steps. Advance beyond 100 and seek back to 100, then probe there. Restoration starts from the initial snapshot and treats every transport frame through 100 as a sample of this subject, running ten steps. It should restore the two steps the subject actually took.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/history/seek/seek.ts
- size: design
- cause: the transport frame log records syncs rather than per-subject step batches
- confidence: sure

## Active subjects retain expired send history after their last event
- where: src/engine/fold/step-sends.ts:45 (logSend)
- scenario: A long-lived fixed-step voice sends on every sample during a burst, then keeps stepping and contributing without sending. Once the burst is entirely older than history.ms, all rows from that burst remain attached to each still-live subject record. logSend only ages them out on another send or rebuild, and the leave-expiry path only runs for records that leave. The history window should release or archive expired rows even if the voice never sends again.
- evidence: read
- severity: low
- fix: src/engine/fold/step-sends.ts, src/engine/history/leave-expiry.ts
- size: design
- cause: send-log expiry is triggered by new send activity or subject departure
- confidence: sure

## Files read

src/engine/fold/contribution.ts
src/engine/fold/step-sends.ts

<!-- done: 4 findings, files read: 2 -->
