## Superseded root ramps still report imaginary turns
- where: src/engine/time/map.ts:781 (turnsOf)
- scenario: Start a root group's ramp from +1 to -1 over 200 ms, then set its rate back to +1 after 50 ms. The old stint remains in the clock history, and turnsOf reports a reversal 100 ms after the original write even though the rate write canceled the ramp first. changesOf supplies that imaginary boundary to the child-clock history trimmer.
- evidence: read
- severity: low
- fix: src/engine/time/map.ts
- size: function
- cause: root turn emitted without checking stint lifetime
- confidence: sure

## Child fade-in can start before its owner exposes any children
- where: src/engine/time/started.ts:37 (startedAt)
- scenario: Cue a group to start at mix time 100 with a linear remap window [50, 150] of length 100. Give a child local start 0 and a 40 ms fade-in. The owner's positive, unchanged clock makes firstUnder extrapolate local 0 to mix time 50, even though ownerReading returns -Infinity until mix time 100. With no placement floor, startedAt dates the fade to 50, making the child fully faded in on the first frame it can show.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: plain-clock shortcut bypasses owner opening
- confidence: sure

## A rebuild seek on a waiting group can overflow the stack when its child opens
- where: src/engine/time/map.ts:590 (datedOn)
- scenario: After the first sync, cue a group for mix time 100 and a stateful child at group time 0. At mix time 50 seek the waiting group to 200 with state rebuild and give it a rate ramp from 1 to 2 over 200 ms, which starts at its opening. Sync to 100 and read the child's origin at delay 0. The ramp selects the historical path. The group opens reading 200, its ramp has no forward crossing of 0, and ownerReadingAt at the rebuild time returns -Infinity because the group was still waiting. datedOn retries with since set to 50. The next call computes the same lower bound and calls itself with identical arguments until the stack overflows.
- evidence: read
- severity: high
- fix: src/engine/time/map.ts
- size: function
- cause: recursive fallback reuses unchanged lower bound
- confidence: sure

## A reversing grandparent dates a child's plateau at the wrong edge
- where: src/engine/time/map.ts:44 (through)
- scenario: Cue an outer group at mix time 0 with seek 400 and rate -1. Give its inner group explicit local start 0, rate 1, and a 400 ms remap that reads 100 throughout own readings 100 to 300. A child at local start 0 reaches elapsed 100 at mix time 100, when the outer group takes the inner group's reading down to 300. nextReach selects the remap's forward edge at own reading 100 because the inner group's own rate is positive, so it answers mix time 300.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: remap inversion uses local rate instead of composed direction
- confidence: sure

## A later owner rate write moves a child's published start mark
- where: src/engine/time/map.ts:27 (mixTime)
- scenario: Cue a child at owner time 50 on an owner that starts at 0 and runs at rate 1. At mix time 200 set the owner's rate to 2. The child's start mark moves from 50 to 125 because the marked path extrapolates back from the current rate anchor instead of reading the stint that actually carried the owner through 50. The existing expected-failure case in test/time-map.test.ts records this sequence.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts, src/engine/marks/marks.ts
- size: function
- cause: published start uses current-clock inversion
- confidence: sure

## Historical owner readings bypass a mix-time start floor
- where: src/engine/time/origin.ts:39 (ownerReadingAt)
- scenario: Pause an outer group at local time 100. Inside it, give an inner group a start anchor to a root voice's start at mix time 300, while the outer group's clock remains paused through 300. Placement records local start 100 and mix-time startFloor 300. Before 300 the inner group still waits, but ownerReadingAt returns its finite child-clock reading as soon as the outer group reads 100. Historical origin queries for the inner group's children can therefore treat those children as readable before the anchor's mix-time floor.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: owner opening check only tests local time
- confidence: sure

## Files read

src/engine/time/map.ts
src/engine/time/origin.ts
src/engine/time/started.ts

<!-- done: 6 findings, files read: 3 -->
