## Restored 2.0.0 owned voices search for crossings before their last rebuild
- where: src/engine/time/old-clocks.ts:96 (stintsGiven)
- scenario: On 2.0.0, cue a child under an owner and seek the child with default state handling at mix time 300 after it has started. Page the voice out with history that includes the seek. Its log shows the rebuild count increasing at 300. The owned-clock conversion returns negative infinity as the rebuild time, so crossing searches after revival can reuse a crossing from before 300 even though the seek rebuilt the records.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: function
- cause: owned-clock migration ignores the logged rebuild transition
- confidence: sure

## Restored 2.0.0 owned voices lose their state-preserving seeks
- where: src/engine/time/old-clocks.ts:91 (stintsGiven)
- scenario: On 2.0.0, run an owned child past a staggered subject's start, then seek the child back short of that start with `state: 'keep'`. Page it out and reload it. The old store records the direct seek in `clocks` with `sought` and `soughtAt`. Revival discards that list for owned voices and labels every replacement clock as a non-seek. A later read of the subject can date its start to the original pass because the origin search cannot see that the seek sent the child short of it.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts, src/engine/voice/voice.ts
- size: design
- cause: owned-clock migration discards recorded seek events
- confidence: sure

## A history length change leaves a motion's cached history range stale
- where: src/engine/time/history-range.ts:34 (leastRead)
- scenario: Read a subject of a motion voice with multiple clock stints at mix time 500 under 200 ms of history. Shorten `historyMs` to 50 and read another subject in the same frame. The first read caches the minimum over [300, 500]. The setter keeps the frame and endpoint unchanged, so the second read still uses that minimum instead of the one over [450, 500]. On a rising clock this retains motion stretches the shortened window no longer needs.
- evidence: read
- severity: low
- size: line
- cause: cache key omits the start of the history window
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/history-range.ts
src/engine/time/old-clocks.ts
src/engine/time/stalls.ts

<!-- done: 3 findings, files read: 4 -->
