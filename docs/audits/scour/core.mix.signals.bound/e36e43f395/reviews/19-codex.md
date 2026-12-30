## A finder can reenter itself through a current-time projection
- where: src/engine/mix/signals/bound.ts:143 (copyBound)
- scenario: With lanes off, place two subjects and cue a signal voice whose finder uses `m.project(m.now).probe(reference)` to choose the indices to return. Probe a placed subject after sync. Each projection creates a bound with a clear reentrancy flag and no completed answer, so the reference probe calls the same finder again until the stack overflows. The nested read should see no membership for the in-progress finder, as it does through a direct nested probe.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: finder reentrancy guard is local to each bound copy
- confidence: sure

## Files read

src/engine/mix/signals/bound-check.ts
src/engine/mix/signals/bound.ts

<!-- done: 1 findings, files read: 2 -->
