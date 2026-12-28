## A same-frame history length change leaves a motion on its old retention window
- where: src/engine/time/history-range.ts:34 (leastRead)
- scenario: Read a history-backed motion whose voice has stints, then set historyMs to a shorter window and read a second subject before syncing again. Both reads have the same frame and mix time but different window starts. The second subject still uses the first window's minimum, so it can retain segments outside the shortened history even when sampled after the setter.
- evidence: read
- severity: low
- fix:
- size: line
- cause: cache key omits the window start
- confidence: sure

## Restoring a legacy owned voice loses the date of a state-rebuilding seek
- where: src/engine/time/old-clocks.ts:96 (stintsGiven)
- scenario: In a 2.0.0 mix with a forward owner, let an owned stateful patch play through elapsed 100, then seek the child to elapsed 150 at mix time 300 with the default state rebuild. Page the voice with its controls on both sides of that call and revive it. The log records the rebuild count changing at 300, but conversion reports rebuiltAt as -Infinity and gives the new stint no seek flag. A rebuilt origin for elapsed 100 can then date the subject to its original crossing at mix time 100, rather than using the clock that began the new run at 300 (which dates elapsed 100 to mix time 250).
- evidence: read
- severity: medium
- fix:
- size: function
- cause: owned-clock conversion discards logged rebuild transitions
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/history-range.ts
src/engine/time/old-clocks.ts
src/engine/time/stalls.ts

<!-- done: 2 findings, files read: 4 -->
