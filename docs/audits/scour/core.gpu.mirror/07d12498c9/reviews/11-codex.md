## A failed shared-patch fold can leave an evicted mirror watching after GPU teardown
- where: src/gpu/mirror.ts:182 (Mirror.prepare)
- scenario: Cue two GPU voices using the same tween patch. Mirror lookup detaches the first mirror but retains it for this fold, and preparation lets it take the watch back. If releasing its queued retarget calls a per-subject `ms` function that throws, the second mirror never gets to take the watch back. Closing the GPU side detaches only the tracked second mirror. The patch retains the evicted first mirror's callbacks, rows, and registration list.
- evidence: read
- severity: medium
- fix: src/gpu/mirrors.ts
- size: function
- cause: evicted mirror can reacquire a persistent watch
- confidence: sure

## Rounding a hard-edge crossing can snap the other axis a frame early
- where: src/gpu/run-row.ts:61 (putRun)
- scenario: Take the two-axis hard-stop glide used by the GPU motion tests and set its release to `[0, 50]`, velocity to `[100, 0.05]`, upper bounds to `[9.516258467855266, 100]`, friction time to 1000 ms, and settle to 0.1. At 100 ms the CPU is still coasting on the first axis because the crossing is at 100.000003 ms. The packed crossing and the shader's elapsed seconds round to the same f32, so the shader applies the hard stop and snaps both axes. The second axis returns about 50.05 instead of 50.00476.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/closed.ts
- size: design
- cause: hard-stop comparison loses the crossing-time residual
- confidence: sure

## Files read

src/gpu/anchors.ts
src/gpu/mirror.ts
src/gpu/numbering.ts
src/gpu/region.ts
src/gpu/run-row.ts

<!-- done: 2 findings, files read: 5 -->
