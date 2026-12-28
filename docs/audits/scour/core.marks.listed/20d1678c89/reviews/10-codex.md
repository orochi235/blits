## An announced mark can be missing at its own reported timestamp
- where: src/engine/marks/listed.ts:48 (announcedMarks)
- scenario: Sync at 0.1, announce a mark at that sync, then rebase and sync at 1000.1 with history retaining the mark. A wide marks query returns timestamp 1000.1 for that announcement. Querying with that exact returned timestamp as both endpoints loses it because 1000.1 minus the offset rounds to a value slightly above 0.1. The same inclusive-boundary mismatch can affect the compacted-mark gap scan.
- evidence: read
- severity: low
- fix:
- size: function
- cause: inclusive boundaries are tested after reversing a rounded timestamp conversion
- confidence: sure

## A reverse drive schedules an already-played mark again on the return leg
- where: src/engine/marks/stamp.ts:38 (stampOf)
- scenario: Play a mark at mix time 80, reverse from 100 to 60, then ramp back toward a positive mix rate with enough history that the ramp can turn. While the active drive is still below 80, ask marks for a host window around its projected return to 80. The finite drivenWhen answer wins and the mark is listed in that future window. The recorded behavior dates a mark the mix played and is running back from at its original host time so a booker does not take it again.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: future crossing takes precedence over a played crossing
- confidence: sure

## A reverse ramp loses marks played on its outbound leg
- where: src/engine/marks/stamp.ts:19 (reachOf)
- scenario: With taped history and a long-running voice whose custom mark is at mix time 200, sync at 0, ramp the mix from +1 to -1 over 1000 ms, and sync through host times 500 and 900. The mix reaches 250 at the turn, then falls back to 90. The mark at 200 was played, but reachOf reports only max(90, 0) as played and stampOf drops it because the remaining drive runs away from it. Both the host mark list and the debugger should still include it.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: design
- cause: played reach ignores forward travel under the drive
- confidence: sure

## Dropping a mix changes its mark forecast when the drive would stop at the history floor
- where: src/engine/marks/stamp.ts:21 (reachOf)
- scenario: Keep taped history from mix time 0, cue a long voice with an upcoming mark at 200, reach 100, and reverse at rate -1 to 20. Ramp from -1 to +1 over 200 ms and ask for the upcoming mark. The live drive will hit the floor before it turns, so the mark is absent. Drop the mix immediately and ask the same question. Its stopped drive now projects past the floor and back up to 200 because its floor is replaced by negative infinity. The dropped mix should read the marks it had at the drop.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: stopped clock discards the drive floor used by the live forecast
- confidence: sure

## The debugger moves a played announcement when reversing into its announcing frame
- where: src/engine/marks/within.ts:48 (marksWithin)
- scenario: At the frame for mix time 700, announce a scored mark for host time 950. Play past it to 1000, then reverse to the same numbered frame that contains the announce call. The mark is still in the announcements, but its seq equals clock.seq, so the drive condition treats it as ahead and maps its shifted timestamp through the reverse drive. At rate -1 that plots it at 450 instead of its played mix time of 950.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: strict frame comparison excludes announcements made in the current replayed frame
- confidence: likely

## Timing discards a waiting child when its owner reverses through zero before turning forward
- where: src/engine/marks/course.ts:396 (firstStart)
- scenario: In a mix without history, start an owner at elapsed 20 and rate -1 with a pending child at owner time 100. Ramp the owner from -1 to +1 over 200 ms while it still reads 20. The owner dips to -30, then reaches 100 on the forward leg. The live retirement path keeps the child because comesTo sees that crossing. The timing path exits at the end of the negative leg, giving the child no showing interval even though it starts on the return leg.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reaching zero on a negative stage is treated as terminal without checking following stages
- confidence: sure

## The debugger reports a future timestamp for an announcement it knows already played
- where: src/engine/marks/within.ts:45 (marksWithin)
- scenario: Announce at host 0 for host time 950, play to 1000, then reverse at rate -1 and sync at host 1300 to mix time 700. Watched.marks identifies the announcement as passed and plots it at mix time 950, but publishes timestamp 1550 because it adds the shifted offset of 600. The Watched.marks contract specifies the timestamp when the mark was passed, which is 950.
- evidence: read
- severity: low
- fix: src/engine/marks/stamp.ts
- size: function
- cause: played announcements reuse the current reverse seek offset
- confidence: sure

## Files read

src/engine/marks/course.ts
src/engine/marks/listed.ts
src/engine/marks/scored.ts
src/engine/marks/stamp.ts
src/engine/marks/within.ts

<!-- done: 7 findings, files read: 5 -->
