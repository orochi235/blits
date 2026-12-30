## Probing outside a bound can leave a rest-less channel's band active
- where: src/engine/mix/signals/bound.ts:343 (runBounded)
- scenario: Keep a bounded lane busy by probing its subjects. Probe one subject inside at weight 1 with band thresholds 0.3 and 0.7. On the next fill set its signal weight to 0 while it remains inside, and probe only the other subjects. The row receives weight 0, but the band reset is deferred until that subject is probed. Move it outside and probe it. The outside cleanup sees the row already at weight 0 and skips the band reset, so the probe can take the lane without turning off the band. When the subject returns at weight 0.5, the old active band can let the channel contribute. A probe outside should turn off the band so that reentry below 0.7 leaves it off. The same weight guard appears in leave for role lanes.
- evidence: read
- severity: medium
- fix: src/engine/mix/signals/bound.ts
- size: function
- cause: numeric zero is treated as proof the band is off
- confidence: likely

## One ball diagnostic can read seven subjects instead of four
- where: src/engine/mix/signals/bound-check.ts:33 (check)
- scenario: Put seven reached subjects just outside an explicit ball, all with signal weight 0. On the eighth sampled frame, floor(7 / 4) yields a stride of 1 and the development check calls all seven signals. The declared four-subject sampling budget should bound the work even when the ring count is not a multiple of four.
- evidence: read
- severity: low
- fix: src/engine/mix/signals/bound-check.ts
- size: function
- cause: stride is rounded down without a sample cap
- confidence: sure

## Files read

src/engine/mix/signals/bound-check.ts
src/engine/mix/signals/bound.ts

<!-- done: 2 findings, files read: 2 -->
