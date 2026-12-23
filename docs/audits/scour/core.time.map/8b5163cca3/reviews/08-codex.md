## A stepped child freezes at the entrance to an end plateau instead of stepping through its exit
- where: src/engine/time/map.ts:887 (endReached)
- scenario: Cue the 100 ms stepped patch from test/time-map.test.ts with freeze after on the forward version of that file's remapped owner. The owner reads 100 from mix time 100 through 300. Probe at 200, then sync and probe at 350. The child plays while exactly at its end, so it owes another 100 ms of steps through mix time 300. The search dates the edge at 100, and the fold skips the final step because the record already stepped past that date. The result depends on the last probe inside the plateau.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frozen-end search uses plateau arrival instead of departure
- confidence: sure

## A stepped child loses the tail of a reverse plateau at its start
- where: src/engine/time/map.ts:447 (lastRunBack)
- scenario: Use the reverse remapped owner and the freeze-before stepped child at local start 100 from test/time-map.test.ts. After the child has played, probe at mix time 200 on the plateau and next probe at 350, after the owner has gone below 100. The patch should step through mix time 300, the plateau exit. The backward search looks for the entrance at mix time 100, outside the search range that starts at the last step, and returns NaN because there was no seek. The remaining 100 ms of steps are lost.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frozen-start search uses plateau arrival instead of departure
- confidence: sure

## An unmarked reach through a reversed ancestor picks the wrong remap edge
- where: src/engine/time/map.ts:41 (through)
- scenario: Use the two nested owners and plateau remap from the reversed-ancestor mark test in test/engine/time/owner.test.ts. At mix time 400 reverse the outer owner. The inner clock still has rate 1 but traverses its remap backward in mix time, so children first read local time 100 at mix time 500 and leave it at 700. A child's nextReach for the elapsed value mapped to local time 100 reports 700. The marked path uses the ancestor's direction and reports the actual arrival at 500. This also affects custom interior marks on a backward leaf becoming forward under the reversed ancestor, because insideOf uses reaches for that leaf.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inverse remap ignores ancestor direction on reach queries
- confidence: sure

## Clock-change enumeration reports the canceled turn of a top-level owner
- where: src/engine/time/map.ts:771 (turnsOf)
- scenario: A top-level owner ramps from rate 1 to -1 over 400 ms at mix time 0. At mix time 100 set its rate to 1. The overwritten ramp remains in the previous stint, so turnsOf still reports a reversal at 200 although the owner was already on a constant positive rate then. changesOf passes the canceled turn to the trimming code as a clock change.
- evidence: read
- severity: low
- fix:
- size: function
- cause: top-level ramp turns are emitted without checking the stint's end
- confidence: sure

## Files read

src/engine/time/map.ts
src/engine/time/origin.ts
src/engine/time/started.ts

<!-- done: 4 findings, files read: 3 -->
