## The motion history horizon misses older child clocks an owner revisits between syncs
- where: src/engine/time/history-range.ts:10 (elapsedRange)
- scenario: With history enabled, run a motion child at rate 10 from owner time 0, then set its rate to 1 at owner time 100. Afterward ramp the owner from a negative rate to a positive rate so it dips to 90 between two syncs above 100, with the child write still inside the history window when the dip occurs. As the window advances to cover the dip and starts after the write, historical clock lookup selects the child's older stint at the dip and reads 900. The range calculation extends the newer clock down to owner time 90 and reports 990. Once a motion change made at child time 950 is older than the window in mix time, pruning can discard the stretch needed at the dip.
- evidence: read
- severity: medium
- size: function
- cause: control snapshots used in place of owner-dependent stint selection
- confidence: likely

## Old-store control restore throws before the first retained stint
- where: src/engine/time/old-clocks.ts:57 (stintsGiven)
- scenario: Page in a legacy voice whose compacted clock list starts at a positive clock index, then restore an earlier control record with a positive past count smaller than that index. stintsAt returns null, and stintCount receives the substituted empty array and reads n from undefined. The controls contain the clock needed to restore that frame.
- evidence: read
- severity: medium
- size: function
- cause: empty stint list passed to a counter that accepts null or a nonempty list
- confidence: sure

## A later backdated fade can read a fade-in stall that was already discarded
- where: src/engine/time/clock.ts:122 (stalled)
- scenario: Start a linear 500 ms fade-in at mix time 0, fade out at 100 and rise at 200, then fade out at 750 and rise at 800. The second rise discards the 100–200 stall because the fade-in would be complete by 800 even after that stall. Now call fade({ at: 400, over: 1000 }) at 800. The new fade-out holds the fade-in at its value at 400. With the stall gone it holds 0.8, although the fade-in had climbed for only 300 ms by then and should hold 0.6.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: design
- cause: stall retention assumes future fade reads cannot move backward
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/history-range.ts
src/engine/time/old-clocks.ts

<!-- done: 3 findings, files read: 3 -->
