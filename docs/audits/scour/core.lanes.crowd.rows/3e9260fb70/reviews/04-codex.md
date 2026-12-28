## Retrying retirement can decrement a subject's idle reach twice
- where: src/engine/lanes/crowd/rows.ts:347 (leaveCrowd)
- scenario: Probe a named tween with a custom easing until its sample is stored bare. Let sparse probing put its crowd to sleep, then retire the tween while another voice still writes its channel. If materializing the old sample throws once when the easing is called again (after another curve has displaced its memo entry), the row keeps its slot and seat although retirement already removed its placement and decremented the subject's idle count. A qualification retry retires the same row and decrements again. A negative idle count fails the `IDLE === 0` test in `Lanes.prepare`, leaving the subject on the general path even after its remaining lanes wake. The decrement and placement removal should happen once, after the sample is safe to hand off.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: placement changes precede a throwing sample reconstruction
- confidence: likely

## A same-time refill can replace an already-probed tween sample
- where: src/engine/lanes/crowd/sample.ts:350 (settle)
- scenario: Use a wide tween from 0 to 100 with `ease: u => u ** exponent`, initially with exponent 1. Warm the lane, then pull at 50 ms of a 100 ms tween and get 50 from its bare path. Have a second tween with a different curve or progress run later in that fill so the single easing memo no longer holds the first answer. Change exponent to 2 and change a separate voice's `level` to force a refill at the same mix time. For the subject already probed, `move` calls `settle`, whose `lane.fix` invokes the first easing again and records 25 as the prior sample. The general path retains the motion delta of 50 for the same time and seek. The refill should reuse the value that the probe actually read.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/bare.ts, src/engine/lanes/crowd/crowd.ts
- size: function
- cause: bare samples reconstruct values by repeating a host callback
- confidence: sure

## Files read

src/engine/lanes/crowd/rows.ts
src/engine/lanes/crowd/sample.ts

<!-- done: 2 findings, files read: 2 -->
