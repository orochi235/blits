## Draining or clearing the due queue leaves peak-sized heap buffers in memory
- where: src/engine/voice/due.ts:133 (DueQueue.clear)
- scenario: A long-lived mix cues a large batch of finite voices, then lets the batch finish and returns to a handful of voices. The heap drops the entries but retains both Float64Array buffers at their peak capacity. Even a history seek that clears and rebuilds the queue for a small roster leaves both buffers allocated for the lifetime of the mix.
- evidence: read
- severity: low
- size: function
- cause: heap buffers only grow
- confidence: sure

## Pausing a voice frozen at its end puts it back on the every-frame queue indefinitely
- where: src/engine/voice/due.ts:270 (dueOf)
- scenario: Let a finite voice with `freeze: 'after'` reach its end, then set its handle's `rate = 0` while another voice keeps the mix playing. Each sync visits and refiles the frozen voice and touches its mark index. Its elapsed time cannot move away from the end until a host write or a newly discovered stagger, both of which already reschedule it.
- evidence: read
- severity: low
- size: function
- cause: frozen-end scheduling treats a stopped clock as one running backward
- confidence: sure

## Files read

src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 2 findings, files read: 2 -->
