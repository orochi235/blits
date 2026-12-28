## Trace-only stagger answers accumulate indefinitely without history
- where: src/engine/voice/stagger/delay.ts:107 (delayAhead)
- scenario: Cue a long-running general voice with a stagger callback on a mix without history, then call `trace(...).of(id, 'x')` for successive string IDs that the live mix never probes. Each trace leaves a reservation for its ID in the voice's strong store. Advancing the mix never expires those entries, whereas the history path marks trace reservations as expendable and sweeps them.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: no expiry or reservation kind in the no-history store
- confidence: sure

## A retired voice leaves its unconsumed revival reservation in the mix forever
- where: src/engine/voice/stagger/staggers.ts:483 (Staggers.prune)
- scenario: With history, fade a subject out of a general motion voice and call `motion.to(subject, value)` to revive it. Retire the entire voice before probing that subject again, then keep syncing past the history window. The revival makes a non-trace reservation. The journal's other entries expire, but this one keeps the journal registered in the mix and keeps its subject strongly reachable. Repeating with short-lived voices accumulates one journal per revival.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/ledger.ts, src/engine/mix/move.ts
- size: function
- cause: durable reservations have no retirement expiry
- confidence: sure

## An untimed retarget asks for stagger again while a met subject is waiting
- where: src/engine/voice/stagger/strays.ts:360 (firstTime)
- scenario: With lanes disabled and no history, give a tween subject a 100 ms stagger, probe it at elapsed 40 ms, and call `motion.to(subject, value)` without a time. The record already has delay 100, but `frameOf` returns NaN while waiting and `firstTime` calls the stagger callback again. If the callback now returns 20, it gives the pending change a projected start at subject time 20 even though the subject has yet to reach time 0. The retarget should schedule from the existing subject clock and should leave the already answered callback alone.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: first-time fallback bypasses the held delay
- confidence: sure

## A revival can stamp a retarget against a delay that its subject never uses
- where: src/engine/voice/stagger/delay.ts:93 (delayAhead)
- scenario: Fade a tween subject out, then revive it with an untimed `motion.to(subject, value)` at voice elapsed 100 ms. Have its stagger callback probe the same subject on the outer invocation, returning 150 ms on the guarded nested invocation and 20 ms on the outer one. Probing inside stagger is allowed. The nested probe meets the subject with 150 ms, leaving it still waiting. The outer call reserves 20 ms anyway, and the retarget takes that answer and lands at subject time 80. It should respect the nested meeting's 150 ms delay and wait for the subject's first read.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the speculative answer path misses a meeting committed by its callback
- confidence: likely

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/ledger.ts
src/engine/voice/stagger/staggers.ts
src/engine/voice/stagger/stray-subjects.ts
src/engine/voice/stagger/strays.ts

<!-- done: 4 findings, files read: 6 -->
