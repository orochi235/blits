## A mix dropped before its first sync keeps accumulating primitive reads
- where: src/engine/mix/debug/early-reads.ts:16 (readEarly)
- scenario: Drop a string-keyed mix from a transport without history before its first sync, then use it to read the stopped pose for successive batches of IDs. Its stopped clock stays unsampled, so each probe adds its ID to the strong set. The earlier first-sync cutoff does not apply because the dropped mix never moves again, even when its former transport syncs.
- evidence: read
- severity: low
- fix: src/engine/mix/probe.ts, src/engine/lanes/pull/pull.ts
- size: function
- cause: early registration also runs on a permanently stopped clock
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/frame.ts
src/engine/mix/debug/watch.ts

<!-- done: 1 findings, files read: 4 -->
