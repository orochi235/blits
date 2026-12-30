## Canceling a Restart press discards a committed size or seed edit
- where: apps/stress/src/main.ts:175 (edited)
- scenario: Change the heatmap size from 5 to 2 and press Restart, then drag off the button before releasing. The input commits on blur while restarting is true, so the edit is skipped. Releasing clears the flag without starting the run, and no button click follows. The input displays 2 while the harness keeps running size 5, even though the committed edit normally starts a run.
- evidence: read
- severity: low
- fix: apps/stress/src/main.ts
- size: function
- cause: input change discarded before restart click is confirmed
- confidence: sure

## A run abandoned under a different hostname stays protected forever
- where: apps/stress/src/dirs.ts:45 (active)
- scenario: Run a long kiosk capture with --root on a shared volume, then kill its worker before cleanup. On another worker, every subsequent prune treats the old .active marker as proof the run is live, even after the heartbeat expires. Repeated interruptions across workers can accumulate arbitrarily many old captures beyond the retention limit.
- evidence: read
- severity: medium
- fix: apps/stress/src/dirs.ts, apps/stress/src/run.ts
- size: design
- cause: foreign process markers have no expiration or liveness check
- confidence: sure

## A failed directory claim can prune a capture without replacing it
- where: apps/stress/src/run.ts:50 (run)
- scenario: With five expired idle captures on a volume that has space to delete but cannot allocate another directory entry, run idle again. Prune removes the fifth capture to make room in the retention count, then claim can fail with ENOSPC or EDQUOT. The runner has discarded one of the five captures it promises to keep and has produced no new directory.
- evidence: read
- severity: low
- fix: apps/stress/src/run.ts, apps/stress/src/dirs.ts
- size: function
- cause: retention assumes the next directory has already been claimed
- confidence: likely

## The digest reports the upper middle window as the median
- where: apps/stress/src/digest.ts:76 (digest)
- scenario: Digest a run with two timing windows whose step p50s are 1 ms and 9 ms, such as a run whose second window starts a heavier workload phase. The median-of-windows row reports 9 ms instead of 5 ms. The read p50 median-of-windows row uses the same upper-middle selection.
- evidence: read
- severity: low
- fix: apps/stress/src/digest.ts
- size: function
- cause: median-labeled rows use a discrete quantile for even sample counts
- confidence: sure

## Dense heatmap tiles leave background showing through the grid
- where: apps/stress/src/paint.ts:35 (edges)
- scenario: Set the browser heatmap to size 100 on a short viewport with a 360-by-180-pixel canvas at device pixel ratio 1. The 100,000 cells require subpixel tiles. The renderer draws each cell as a separate antialiased rectangle over the cleared canvas. Two opaque neighboring cells that each cover half a pixel leave part of the canvas background showing through that pixel under source-over compositing. An opaque tile grid should stay opaque wherever the cells cover it, with adjacent colors blended at the display resolution.
- evidence: read
- severity: low
- fix: apps/stress/src/paint.ts
- size: design
- cause: independent antialiased fills composite shared pixels over transparency
- confidence: likely

## Files read

apps/stress/src/app.css
apps/stress/src/digest.ts
apps/stress/src/dirs.ts
apps/stress/src/flags.ts
apps/stress/src/main.ts
apps/stress/src/paint.ts
apps/stress/src/play.ts
apps/stress/src/records.ts
apps/stress/src/registry.ts
apps/stress/src/run.ts

<!-- done: 5 findings, files read: 10 -->
