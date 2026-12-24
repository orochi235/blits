## Trimming can erase the last forward arrival at a freeze edge
- where: src/engine/time/trim.ts:281 (endings)
- scenario: Cue a stateful patch with a 300 ms span and freeze after. Let its clock run from 0 to 400, reverse to 250, run forward to 350, then seek back to exactly 300 with state kept and continue forward. The seek back to the edge is not a forward arrival, so a frozen record should still step to the crossing on the 250-to-350 leg. After enough rate writes to trim those clocks, the backward scan stops at the seek's low of 300 and leaves the approach unprotected. The thinning pass joins the 400-to-250 and 250-to-350 legs into a descending 400-to-350 clock, so the last-arrival search falls back to the initial crossing.
- evidence: read
- severity: medium
- fix: src/engine/time/trim.ts
- size: function
- cause: an equal low ends the scan even when the landing does not count as an arrival
- confidence: sure

## Trimming shifts the backward crossing used by a record frozen before its start
- where: src/engine/time/trim.ts:270 (endsOf)
- scenario: On a mix kept active by another voice, cue a stateful patch with freeze before and delay 0. Run at rate 1 until mix time 400, at -1 until 820 (elapsed -20), then at 1 until 830 (elapsed -10). Make enough subsequent rate writes to trim while keeping elapsed between -19 and -1. The backward arrival at elapsed 0 was at mix time 800. No freeze-before edge is protected, so thinning joins the reversal and rebound into a line from elapsed 400 at 400 to elapsed -10 at 830. That line crosses 0 around 819.5, so a frozen record looking up its step boundary can use a later time.
- evidence: read
- severity: medium
- fix: src/engine/time/trim.ts
- size: function
- cause: edge protection only covers the forward freeze
- confidence: sure

## Files read

src/engine/time/limits.ts
src/engine/time/stints.ts
src/engine/time/trim.ts

<!-- done: 2 findings, files read: 3 -->
