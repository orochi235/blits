## Timing dates future passes by the old transport pace during a reverse drive
- where: src/engine/marks/timing.ts:95 (work)
- scenario: On a mix with a history tape, cue a long-running voice and a second voice starting at mix time 800 before syncing at host times 0 and 500. Set the mix rate to -1, then immediately ramp it to +1 over 200 ms. The drive reads mix time 500 again at host time 700 and reaches the second cue at host time 1000. Timing converts the start and both stretch endpoints with the old pace, which puts the start at host time 800. The answer should account for the active drive, as the mark timestamp does.
- evidence: read
- severity: medium
- fix: src/engine/marks/stamp.ts
- size: function
- cause: host timestamp conversion ignores the transport drive
- confidence: sure

## A mark read inside the reduction callback can see an unfinished index
- where: src/engine/marks/marked.ts:247 (rebuild)
- scenario: Cue a voice with a positive fade-in and configure the reduce callback to inspect the mix's marks, using a local guard that returns false on reentry. On the first mark query, rebuilding the voice's in mark calls the reduction callback again. The nested mark query sees all already cleared and no dirty voices, so it searches the still-empty base and misses even the voice's start. The nested read should see the current marks.
- evidence: read
- severity: low
- fix: src/engine/marks/listed.ts
- size: function
- cause: the rebuild clears its pending flag before it publishes its entries
- confidence: sure

## Files read

src/engine/marks/marked.ts
src/engine/marks/timing.ts

<!-- done: 2 findings, files read: 2 -->
