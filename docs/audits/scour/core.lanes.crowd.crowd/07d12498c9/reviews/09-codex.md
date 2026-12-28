## Retargeting or retiring a tween can call its easing again for a frame already read
- where: src/engine/lanes/crowd/bare.ts:146 (unbare), src/engine/lanes/crowd/bare.ts:171 (unbareLane)
- scenario: Cue a numeric tween with a callback easing that reads another mix, which the callback rules allow. Probe midway once the tween is on the bare path. Change the mix the easing reads, and sample another tween at a different progress so the shared `left` memo no longer holds the first tween's easing result. Retarget the first tween or retire its voice. Materializing its last sample calls the host easing again, so it can save a different value under the old fill's stamp or throw from the retarget or retirement if the dependency now throws. The old fill should retain the value it actually showed.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/sample.ts, src/engine/lanes/crowd/crowd.ts
- size: function
- cause: callback-based samples are reconstructed from time and curve identity alone
- confidence: sure

## A probe made by an earlier crowd row is missed by later rows in the same loop
- where: src/engine/lanes/crowd/crowd.ts:317 (rows)
- scenario: Warm a crowd with an earlier named callback patch and a later named tween so both subjects are already placed. On the first fill of a new frame the earlier patch probes the tween's subject from inside its callback. That probe takes the general path and saves the tween's delta. If the tween is handled by the same `rows` loop, such as a tween with a numeric fade in, the loop still has `probed = false` from before the callback. It samples the tween again instead of taking `move` and reusing the delta. An easing whose dependency returns a different value on the second call can therefore give two poses for that subject in the same frame. A nested probe from a custom easing can produce the same sequence between consecutive rows in `bareRows`. In either loop, an intervening easing read with a different curve or progress evicts the shared easing memo so the second sampling reaches the callback.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/bare.ts
- size: function
- cause: the probe-count guard is captured before callbacks run
- confidence: sure

## Files read

src/engine/lanes/crowd/bare.ts
src/engine/lanes/crowd/crowd.ts
src/engine/lanes/crowd/placed.ts
src/engine/lanes/crowd/seat.ts

<!-- done: 2 findings, files read: 4 -->
