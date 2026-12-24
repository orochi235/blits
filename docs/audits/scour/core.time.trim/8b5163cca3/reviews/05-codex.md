## Trimming can erase a forward seek that reset a subject's origin
- where: src/engine/time/trim.ts:414 (joined)
- scenario: Play a stateful voice with an already-met 100 ms stagger past the delay to elapsed 200, then run it backward at rate -1 to 55. Seek forward to 60 with state: 'keep', continue backward at -1 for 10 ms, then turn forward and cross 100 again. Keep writing rates at intervals of at least 100 ms. The seek lands short of the stagger, so lastShort uses it to start dating the subject again. The two short reverse legs can be joined as the oldest clocks compact. The seek went forward and the leg after it added no newly reached elapsed time, so neither the jump guard nor the protected dating ranges protect it. The joined clock carries only the first leg's seek flag and timestamp, so lastShort loses the reset and originOf can fall back to the original crossing of 100.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: merge eligibility tests jump direction instead of whether a seek resets an origin
- confidence: likely

## Returning to the freeze boundary can let trimming erase the last arrival
- where: src/engine/time/trim.ts:282 (endings)
- scenario: On a voice with freeze: 'after' and a 100 ms span, first play to elapsed 200. Reverse to 50, play at rate 0.5 to 75, then at rate 1 to 110. Run backward to exactly 100 without going below it and pause there. Make further clock writes while it stays at 100, such as queuing and cancelling backward ramps before syncing. Once the earlier legs are trimmed, endings stops as soon as a later leg has a low of 100, before protecting the actual forward arrival 25 ms into the rate-1 leg. Thinned can drop that leg because the preceding rate extrapolates from 75 to 92.5 over it, within the recorded extrema. The frozen subject then loses the time it should have stepped to.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reaching the boundary is treated as having been strictly short of it
- confidence: likely

## A long retained owner history can throw during a child clock write
- where: src/engine/time/trim.ts:222 (breaksOf)
- scenario: Run an owner and child with a 30-minute history window and write both rates on each frame of a 120 Hz sync loop. Once the child has clocks old enough to compact, its owner can still have over 200,000 clock writes inside the history window. Each finite write contributes a change, and breaksOf passes all the changes as arguments to one push call, exceeding the argument limit on JavaScript engines such as V8. A valid child rate write then throws during compaction.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unbounded argument spread over retained clocks
- confidence: sure

## Files read

src/engine/time/limits.ts
src/engine/time/stints.ts
src/engine/time/trim.ts

<!-- done: 3 findings, files read: 3 -->
