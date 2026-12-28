## A frozen voice misses a rewind when the transport hands sampling back to the mix grid
- where: src/engine/voice/due.ts:261 (dueOf)
- scenario: Attach a mix with its own 100 ms grid to a transport and sync at 0. Cue a 50 ms patch with `freeze: 'after'`. Sync the transport at 60, enable its matching 100 ms grid, then sync again at 60. The transport grid starts at 60, so the voice freezes at sample 60 and is removed from the queue. Turn the transport grid off and sync once more at 60. Both grid writes stir the mix and the repeated timestamp lands that work, but the restored mix grid samples at 0. The queue still skips the voice and its handle reports frozen. A full visit at sample 0 makes it live again.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: frozen scheduling assumes sampled time only advances
- confidence: sure

## Pausing voices at their frozen end makes them due on every frame
- where: src/engine/voice/due.ts:270 (dueOf)
- scenario: Let a set of finite voices with `freeze: 'after'` reach their ends. Set their handles' rates to 0 to keep their final poses while other voices continue playing on the mix. Each stopped voice is now taken, visited, and refiled on every sync, indefinitely. Its clock is stationary and it has no other work due, so it should stay off the queue until a handle write, a new stagger, or another change can move it off the edge.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the thaw check treats a stationary clock as capable of running backward
- confidence: sure

## Files read

src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 2 findings, files read: 2 -->
