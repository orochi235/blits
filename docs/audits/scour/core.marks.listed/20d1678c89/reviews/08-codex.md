## A mark played on the rising leg of a reverse drive disappears on the way back
- where: src/engine/marks/stamp.ts:19 (reachOf)
- scenario: On a taped mix running at rate 1, cue a long voice with a custom mark at mix time 1200. At mix time 1000, ramp to rate -1 over 1000 ms. The drive reaches mix time 1250 at host time 1500. Sync there, then sync at host time 1900, when the drive is moving backward at mix time 1090. The voice still has its custom mark, but `drivenWhen` finds no future arrival and `playedStamp` rejects 1200 because `reach.played` is only 1090. The mark should retain the host timestamp at which the drive passed it on the way up.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: design
- cause: played reach uses the drive origin and current position without tracking its high-water mark or passage times
- confidence: sure

## Syncing during a reverse ramp moves a scheduled announcement on the debugger timeline
- where: src/engine/marks/within.ts:45 (marksWithin)
- scenario: Extend the existing reverse-ramp debugger test. Sync at 0, ramp from rate 1 to -1 over 1000 ms, and announce a mark for host time 750. The debugger initially plots it at mix time 187.5. Sync at host time 300, when the drive reads mix time 210. The seek has set the transport offset to 90, so the mark is now treated as a prediction for host time 840 and plotted at mix time 134.4. The drive is still following the same ramp and should plot the scheduled host time 750 at mix time 187.5.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: announcement dating uses the replay offset in place of the active drive's host-time origin
- confidence: sure

## An announcement can disappear when queried at its own returned timestamp
- where: src/engine/marks/listed.ts:48 (announcedMarks)
- scenario: Sync an untaped mix at host time 0.1, announce a mark for host time 0.2, then rebase and sync at 1000. The offset is 999.9 and a broad `marks` query returns the announcement at 1000.1. Querying `marks(1000.1, 1000.1)` then omits it because subtracting the offset yields approximately 0.20000000000004547, which excludes its stored time of 0.2. The inclusive range should contain the timestamp returned by the broad query. The gap search applies the same comparison to archived marks.
- evidence: read
- severity: low
- fix:
- size: function
- cause: subtracting the offset to compare bounds fails to invert the rounded addition used for the returned timestamp
- confidence: sure

## Dropping a mix can add an unreachable voice mark to its snapshot
- where: src/engine/marks/stamp.ts:21 (reachOf)
- scenario: On a taped transport starting at mix time 0, cue a long voice with a custom mark at 30. Sync to 20, set the rate to -1, then ramp it to 1 over 200 ms. The drive will hit the history floor at 0 before turning forward, so the live mix cannot forecast the mark at 30. Drop that mix before the next sync. The copied drive still has the same ramp, but its listing uses a floor of negative infinity and now forecasts the mark on the upswing. The dropped mix should retain the mark answer it had at the drop.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: stopped copies lose the drive's history floor
- confidence: sure

## Timing a finished child uses the outgoing speed at a remap corner
- where: src/engine/marks/course.ts:458 (paceAt)
- scenario: Use a piecewise-linear owner remap that advances at unit speed up to mix time 100 and then has a plateau. Finish a child's fade out at 100 and ask for its timing after it leaves. The child's clock ran at unit speed up to its finish, but the historical timing calculation asks for the remap slope in the outgoing direction at the corner and reports rate 0. The finished child's rate should come from the leg on which it finished.
- evidence: read
- severity: low
- fix:
- size: function
- cause: historical remap speed uses the forward sampling side at the end boundary
- confidence: likely

## Files read

src/engine/marks/course.ts
src/engine/marks/listed.ts
src/engine/marks/scored.ts
src/engine/marks/stamp.ts
src/engine/marks/within.ts

<!-- done: 5 findings, files read: 5 -->
