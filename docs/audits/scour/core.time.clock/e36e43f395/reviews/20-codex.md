## Legacy owned clocks can inherit the date of a superseded write
- where: src/engine/time/old-clocks.ts:100 (keyOf)
- scenario: In a legacy store, set a child to rate 2 at owner time 100, then set it to rate 3 while the owner is held at 100. Let the owner advance and return to exactly 100 without crossing below it, then set the child back to rate 2. The two rate-2 clocks have the same anchor, elapsed, rate and ramp. The converter dates the final clock by the first rate-2 write. A course reconstructed from the final controls then reads the rate-2 clock across the intervening excursion, which played at rate 3.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: clock value used as write identity
- confidence: sure

## Legacy owned seeks lose their seek boundaries
- where: src/engine/time/old-clocks.ts:92 (stintsGiven)
- scenario: Page out a legacy owner whose child was sought from elapsed 100 to 500 at owner time 100 with the default state policy. The older clock and its replacement are present in the saved controls, with a change in rebuild count. After conversion both stints say `sought: false` and `soughtBy: -Infinity`. Consumers such as `changesOf` and `firstJump` treat that write as an ordinary clock change and cannot report the seek that jumped over elapsed 300. The conversion should preserve the seek when the saved clocks establish it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: owned conversion hardcodes seek metadata
- confidence: sure

## Contiguous fade stalls grow the stall list indefinitely
- where: src/engine/time/stalls.ts:21 (stalled)
- scenario: On a looping voice with a fade-in, call `fade({ over: 100 })`, then every 16 ms call `rise()` followed by another `fade({ over: 100 })` at the same mix time. The fade-in has one uninterrupted hold, but each pair of calls adds three numbers to the live list, even on a mix with no history. A contiguous hold can be represented by a single stretch without losing any backdated reads.
- evidence: read
- severity: low
- fix:
- size: function
- cause: adjacent intervals are never coalesced
- confidence: sure

## Opening a held arc enter can discard motion history still visible in the hold
- where: src/engine/time/history-range.ts:29 (leastRead)
- scenario: Use a 50 ms history and a motion as the only enter of an arc with a 100 ms enter and a long hold. Schedule a motion change for voice time 125 before mix time 150. The enter holds its pose at voice time 100 from mix time 100 onward. At mix time 200, call the arc's `fade({ at: 50, over: 1000 })` so the enter plays through the fade and its live stop becomes Infinity. The horizon for [150, 200] then reads the enter as running from 150 to 200 throughout. A live motion read can commit the scheduled change and prune the stretch ending at voice time 125, even though projecting mix time 175 restores the hold and needs the stretch at voice time 100.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts, src/engine/marks/course.ts
- size: design
- cause: current arc stop applied to the entire retention window
- confidence: likely

## Files read

src/engine/time/clock.ts
src/engine/time/history-range.ts
src/engine/time/old-clocks.ts
src/engine/time/stalls.ts

<!-- done: 4 findings, files read: 4 -->
