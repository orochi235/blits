## An owned voice can keep every clock indefinitely with a rolling history window
- where: src/engine/time/stints.ts:204 (trim)
- scenario: In a mix with short rolling history, loop an owner by seeking it back to zero. On each lap let a child run onto its later clocks, write new rates later in the lap, and record a snapshot after returning to zero while the child is back on its first clock. Space the writes so the oldest retained snapshot is one of the zero snapshots on each trim pass. The snapshot's active stint is always zero, so the trim cutoff stays at zero and the child's list grows on every lap. The rolling window needs the first clock and clocks its snapshots can return to, but should not hold every obsolete rewrite between them indefinitely.
- evidence: read
- severity: medium
- size: design
- cause: one low active stint number pins the entire suffix
- confidence: likely

## Trimming can remove a clock still used by a newer in-window snapshot
- where: src/engine/time/stints.ts:204 (trim)
- scenario: Write several child rates at distinct owner-local times. Once the oldest retained snapshot runs on a late child clock, rewind the owner during the history window and take a newer snapshot on an early child clock. Return the owner forward and make rate writes until trim runs, with the child now on a late clock. An early clock that never extends the dated elapsed range can be discarded by thinned even though the newer snapshot was running on it. Restoring that snapshot restores the saved clock fields and stint number, but running falls back to the predecessor in the compacted list, so the next clock traversal or departure uses the wrong list entry. History within the window should restore the active clock and its neighbors consistently.
- evidence: read
- severity: medium
- fix: src/engine/time/stints.ts, src/engine/time/trim.ts
- size: design
- cause: the oldest snapshot's active stint is treated as the minimum across snapshots
- confidence: likely

## Files read

src/engine/time/limits.ts
src/engine/time/stints.ts
src/engine/time/trim.ts

<!-- done: 2 findings, files read: 3 -->
