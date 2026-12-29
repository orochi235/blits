## A paged mix retains GPU drop snapshots in memory for its entire run
- where: src/gpu/reads.ts:228 (Reads.drop)
- scenario: Use a named GPU mix with a history store and one long-lived looping shader voice. Drop and reuse the same registered subject once in each successive sampled frame. Each drop adds a clock snapshot. Reads.read skips age pruning when the pager is present, and sweepDrops keeps snapshots for frames that the store might still serve. The array grows with the session after those frames have paged out, even though the store is documented to bound the in-memory history.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts, src/gpu/side.ts
- size: design
- cause: GPU drop clocks have no paging path
- confidence: sure

## A seek calls stagger for newly registered subjects before any fold
- where: src/gpu/reads.ts:174 (Reads.back)
- scenario: Fold a looping voice with a stagger callback and no fixed subject list for subject A, then register A and a new subject B. Seek back without requesting a GPU channel. Relist has materialized per-row clocks, so back calls Answers.of and invokes stagger for B even though B has no clock to restore. If B's stagger data is populated by the host after the seek, the callback can throw during restoration. Seeking should restore existing clocks and leave the first lookup for B to the first fold that needs it.
- evidence: read
- severity: medium
- fix: src/gpu/answers.ts
- size: function
- cause: clock restoration uses the live answer-building path
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/reads.ts
src/gpu/weight.ts

<!-- done: 2 findings, files read: 4 -->
