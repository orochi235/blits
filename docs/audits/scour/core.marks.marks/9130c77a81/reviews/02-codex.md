## A scheduled fade can list the active part ending while it will still be playing

- where: src/engine/marks/arcs.ts:187 (partEnd)
- scenario: Cue a 100 ms active part with a 100 ms exit and schedule an 80 ms fade starting at 80 ms, with no blend. Before the fade begins, the active child's end is listed at 100 ms because its segment still uses the original hold. Once the fade begins, the hold is treated as open, the exit is skipped, and the active child plays through to 160 ms. The scheduled fade already determines that 160 ms end.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts
- size: function
- cause: part timing uses the live fade only when extending the hold
- confidence: sure

## A replacement enter refused under a reversing owner leaves the arc behind

- where: src/engine/marks/arc-cue.ts:86 (cueArc)
- scenario: Sync an owner running backward from a positive seek until its local clock is still positive. Cue a named arc on that owner with no explicit start and an enter using a fresh spring, named subjects, replaces, and a finite duration. The arc starts at the parent's current reading and its enter is at local time 0. Preflight accepts equality as immediate, but the child cue's startsOn rejects equality on the backward owner's clock. The call throws after installing the arc owner, even though the part was supposed to be checked before any cue.
- evidence: read
- severity: medium
- fix: src/engine/marks/arc-cue.ts, src/engine/time/owner.ts
- size: function
- cause: replacement preflight omits clock direction at the start boundary
- confidence: sure

## Pausing an arc during its exit moves its already reached coast and out marks

- where: src/engine/marks/arcs.ts:222 (arcMark)
- scenario: Cue a 100 ms active part and a 200 ms exit with history. Sync to 150 ms and pause the arc with its handle's rate setter. The coast and out were at 100 ms, but timeAt on the paused clock answers its 150 ms anchor for the 100 ms boundary. An anchor asking when the exit started now gets 150 ms. Both marks should stay at 100 ms, as they do when an ordinary fade has begun in the exit and arcMark uses the clock's earlier crossing.
- evidence: read
- severity: medium
- fix: src/engine/marks/arcs.ts
- size: line
- cause: coast uses the current inverse after the boundary was reached
- confidence: sure

## Preparing a later announcement window can still leave it unreadable

- where: src/engine/marks/listed.ts:72 (announcements)
- scenario: With the paged history setup in test/engine/history/paging-recovery.test.ts, announce the same name at 10, 20, 60, and 100 ms, then advance until the middle announcements are compacted. Prepare at 50 ms and ask for marks from 55 to 65 ms. The test's memory store returns the record at 60 ms, and the requested window is entirely after the prepared time. The query still throws HistoryMiss because it compares that preparation against the unrelated compacted mark at 20 ms.
- evidence: read
- severity: medium
- fix: src/engine/marks/listed.ts, src/engine/history/paging.ts
- size: design
- cause: a single transport-wide earliest paging time gates every subrange
- confidence: sure

## An arc child has a predictable end but no predictable out mark

- where: src/engine/marks/marks.ts:89 (markOf)
- scenario: Cue an arc with a named 100 ms enter and a longer active part, without a blend. Before playback passes 100 ms, the enter's end is listed at 100 ms through partEnd, but its out mark is missing because the child freezes at its pass end. A voice anchored to the enter's out cannot be placed ahead of the known instant when the arc removes the enter.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: line
- cause: forced part retirement is used for end only
- confidence: sure

## Turning a voice backward removes a custom mark it already reached

- where: src/engine/marks/marks.ts:191 (insideOf)
- scenario: In a mix with history, cue a 500 ms voice with a custom mark at 100 ms. Sync to 200 ms and set the voice's rate to -1. Query the already played interval around 100 ms. The custom mark disappears because the direction check reads the current rate before reconstructing the first crossing. The clock was running forward at the recorded crossing, and reversing it at 200 ms should only rule out new backward crossings.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: current direction gates historical crossings
- confidence: sure

## Retiring an arc under history moves an expired part's end to the arc's end

- where: src/engine/marks/marks.ts:94 (markOf)
- scenario: With history enabled, cue a named 100 ms enter and a 300 ms active part, without a blend. The enter's end is listed at 100 ms while the arc runs, and the enter has zero weight after that point. When the arc retires at 400 ms, the enter is retired with it and gets doneAt of 400 ms. A history query now lists the same enter ending at 400 ms instead of its 100 ms boundary. Keeping the child available for seeks should preserve the boundary it actually played.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts, src/engine/marks/arcs.ts, src/engine/voice/fade.ts
- size: function
- cause: the child cleanup timestamp replaces its previously listed part boundary
- confidence: sure

## Files read

src/engine/marks/arc-cue.ts
src/engine/marks/arcs.ts
src/engine/marks/listed.ts
src/engine/marks/marks.ts

<!-- done: 7 findings, files read: 4 -->
