## A nested owner running backward through a plateau dates the far end of the hold
- where: src/engine/time/map.ts:44 (through)
- scenario: An outer owner starts at elapsed 400 and runs at −1. Its inner owner starts at local 0, runs at +1, and remaps its own 100–300 ms to child time 100. Ask when a child starting at 0 with rate 1 reaches elapsed 100. It first reads 100 at mix time 100. The next-reach path selects the forward edge of the inner plateau because the inner rate is positive, and returns mix time 300, when the hold ends.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: plateau inversion uses local rate sign instead of direction through ancestors
- confidence: sure

## A child's past start mark moves when its owner changes rate
- where: src/engine/time/map.ts:27 (mixTime)
- scenario: A child starts at owner time 50 with the owner running at rate 1. At mix time 200 change the owner's rate to 2. The child's start mark moves from 50 to 125 because startOf inverts the new anchor instead of the clock that read 50. The expected-failure case in test/time-map.test.ts exercises this call order.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts
- size: function
- cause: start mark uses the current-clock projection for an established event
- confidence: sure

## A remap step can fabricate a child crossing while switching to a clock below the target
- where: src/engine/time/map.ts:338 (met)
- scenario: The stepped-remap case recorded in docs/TODO.md jumps the owner's local time from 475 to 550, onto a child seek stint that lands below the requested elapsed time. The old child's inverse falls inside (475, 550). met inverts that skipped local value to the step boundary and reports a crossing there even though the child's actual readings on both sides are below the target. crossing and endReached consequently treat the target as reached.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: inverse of a discontinuous remap loses the actual readings on either side
- confidence: sure

## An interrupted root-owner ramp still contributes its canceled turn to clock-history segmentation
- where: src/engine/time/map.ts:780 (turnsOf)
- scenario: Start a root owner's ramp from +1 to −1 over 200 ms and overwrite it after 50 ms with a positive rate. The old ramp's hypothetical zero crossing at 100 ms is still emitted as a change by changesOf. A descendant that writes rates often enough to trim its clock history splits its legs at that phantom turn. Only the real rate write at 50 ms should cut those legs.
- evidence: read
- severity: low
- fix:
- size: function
- cause: root ramp turns bypass the stint's end bound
- confidence: sure

## A clock origin can fall before the absolute start of a child anchored under a stopped owner
- where: src/engine/time/map.ts:596 (openedAt)
- scenario: Pause an owner at local time 100, then cue a stateful child against an external mark at mix time 300. The anchor resolves to local time 100 with a mix-time floor of 300. The child stays pending through the floor, but openedAt uses the local equality at cue time and firstRead dates elapsed 0 from before 300. A subject first read at opening can step through the time the child was still waiting.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: origin search treats a local start as sufficient despite the absolute floor
- confidence: likely

## A pair of owner seeks at the same mix time can restore an origin its first seek invalidated
- where: src/engine/time/map.ts:678 (lastShort)
- scenario: Play a stateful child with a 100 ms stagger under a unit-rate owner to mix time 150. At that time seek the owner to 0 with state kept, then seek it to 200 with state kept. The first seek sends the child short of its stagger. After the second, lastShort reads the owner's final clock at 150 for both writes, sees the child at 200 for both, and keeps the original origin at 100. The equivalent two seeks on the child are checked stint by stint and date the record from the run after the short seek.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: design
- cause: individual landing checks stop at the child and ancestor landings collapse by timestamp
- confidence: sure

## Files read
src/engine/time/map.ts
src/engine/time/origin.ts
src/engine/time/started.ts

<!-- done: 6 findings, files read: 3 -->
