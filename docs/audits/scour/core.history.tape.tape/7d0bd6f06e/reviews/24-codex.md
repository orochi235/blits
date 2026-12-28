## A cue on a mix created asleep inside Mix.call starts too early on replay
- where: src/engine/history/tape/onseek.ts:85 (call)
- scenario: At mix time 100, use Mix.call on an existing mix to create an empty mix on the same transport, read the new mix's inert property, and cue a voice with no explicit start on it. The original cue waits for the next sync, say at 200. After seeking behind the call, replay creates a fresh mix. The recorded sleep wrapper targets the original mix, and replay disables normal dozing, so the cue starts at 100 on the fresh mix. A probe after the wake sees an extra 100 ms of voice progress.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/time/transport/joined.ts
- size: design
- cause: recorded wake is bound to the original mix before the replayed callback creates its replacement
- confidence: sure

## Recording a branch overwrites the wake time still needed by the saved branch
- where: src/engine/history/tape/tape.ts:148 (record)
- scenario: Fade a sleeping frozen voice over 100 ms at mix time 1000, sync to wake it at 2000, and tape a marker on that future. Seek to 1500, where the fade is still waiting, and tape a different marker to make a branch. Recording it calls cutWakes, which overwrites the shared wake object's time. Return to the fork, switch to the saved future, then replay from before the fade. The saved fade operation now reads the overwritten wake time, so the fade can already be finished before 2000 instead of starting at 2000.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts
- size: design
- cause: branch recording mutates wake metadata captured by a shared tape operation
- confidence: sure

## A tape that evicts entries in batches loses the surviving head's replay stamp
- where: src/engine/history/tape/tape.ts:209 (record)
- scenario: Use a TapeMaker without idAt that wraps the bundled tape and prunes two oldest entries at a time from recordEntry to keep its size bounded. Record at 100, 200, 300, and 400, with the fourth record pruning 100 and 200. The surviving head at 300 needs to be rekeyed from predecessor 200 to the root. record passes the metadata for 200 instead. A seek back to a retained frame between 200 and 300 then treats the call at 300 as unsynced when playing forward.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: eviction recovery assumes the new head is either the old second entry or the new entry
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/stagger-branches.ts
src/engine/history/tape/tape.ts

<!-- done: 3 findings, files read: 3 -->
