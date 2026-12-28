## A mark reached on the forward half of a reversing ramp disappears after the turn
- where: src/engine/marks/stamp.ts:19 (reachOf)
- scenario: On a taped mix running at +1, sync to 200 with a cue using `anchor: { start: 225 }`, then ramp to -1 over 200 ms. Sync through host time 300, where the mix peaks at 250, and to host time 400, where it is back at 200. The start has played and the backward drive will not get back to it. The fallback treats 200 as the furthest the mix ever played, so the start disappears from the historical mark list instead of retaining its crossing near host time 229.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: design
- cause: drive reach uses the endpoints and ignores the played forward stretch
- confidence: sure

## Announced marks move to later host times during reverse playback
- where: src/engine/marks/listed.ts:46 (announcedMarks)
- scenario: Sync a taped mix at 0, announce a beat for host time 50, and sync to 100. Set rate to -1 and sync at host time 125, rewinding mix time to 75. The surviving announcement still has at=50, but the seek has moved offset to 50. marks(50, 50) loses the beat and marks(100, 100) reports it alongside the wrong host time. The debugger's marksWithin likewise reports timestamp 100 for the beat at mix time 50.
- evidence: read
- severity: medium
- fix: src/engine/marks/within.ts, src/engine/time/transport/announce.ts
- size: design
- cause: historical announcements use the current reverse-seek offset
- confidence: sure

## Rewinding past a rate change loses the pace needed to date marks already played
- where: src/engine/marks/stamp.ts:48 (playedStamp)
- scenario: On a taped mix with a cue anchored to start at mix time 150, play at +1 through host time 100 and then at +2 through host time 150. The cue starts at host time 125. Reverse at -1 and sync at host time 300, putting mix time at 50. The seek cuts the +2 pace out of the current clock. The fallback adds back the drive's starting offset but still inverts the rewound +1 pace, dating the played start at host time 150 instead of 125.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: design
- cause: played timestamps invert the rewound pace
- confidence: sure

## Dropping a mix reveals a future mark its drive would never reach
- where: src/engine/marks/stamp.ts:21 (reachOf)
- scenario: Sync a taped transport from 0 to 100 with a mix that has a cue anchored to start at mix time 150. Set the transport rate to -1 and ramp to +1 over 800 ms. The drive would hit the history floor at 0 before it could turn, so the live mix lists no start. Drop the mix immediately and query the same broad host window. The stopped copy substitutes -Infinity for the floor and now lists the start on the hypothetical upswing, although its read should preserve what the mix showed at the drop.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: stopped copy discards the reverse drive's floor
- confidence: sure

## Timing omits a pending child's show interval when its owner turns forward at zero
- where: src/engine/marks/course.ts:396 (firstStart)
- scenario: With no history, start a group at owner time 100 and keep it open with a looping child. A second, finite child waits for owner time 200. At mix time 0 set the group rate to -1 and ramp it back to +1 over 400 ms. The owner's clock touches 0 at mix time 200, then climbs to the second child's start at mix time 500. Playback keeps the pending child because its owner turns and reaches the start. The timing walk exits on the reverse stage ending at 0, so it never sees the forward stage and omits the second child's show interval.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reverse cancellation inferred from the stage endpoint alone
- confidence: likely

## Files read

src/engine/marks/course.ts
src/engine/marks/listed.ts
src/engine/marks/scored.ts
src/engine/marks/stamp.ts
src/engine/marks/within.ts

<!-- done: 5 findings, files read: 5 -->
