## The tile painter leaves part of the canvas unpainted
- where: apps/stress/src/paint.ts:58 (fillTiles)
- scenario: Open the heatmap at size 0.003 on a 560-by-400 canvas. Three cells produce a 2-by-2 grid and only three slots receive paint, leaving the lower-right quarter as background even though fillTiles promises to fill the canvas.
- evidence: read
- severity: low
- size: function
- cause: the last row keeps the full row's column widths
- confidence: sure

## A stale active marker from a remote host prevents pruning forever
- where: apps/stress/src/dirs.ts:45 (active)
- scenario: A benchmark with its output root on a shared filesystem is killed on another host during capture. Its .active file survives because the runner cannot execute its finally block. Subsequent runs on this host skip that directory even after it has aged past the retention window and fallen out of the newest five. Repeated interrupted runs leave permanently retained captures.
- evidence: read
- severity: low
- size: design
- cause: remote ownership has no expiry or liveness check
- confidence: sure

## Canceling a restart click can swallow a committed settings edit
- where: apps/stress/src/main.ts:176 (edited)
- scenario: Edit the size, press Restart so the input blurs and commits, drag away, and release outside the button. The input's change is ignored while restarting is true, pointerup only clears that flag, and the canceled click never starts the run. The edited size stays visible while the old workload keeps playing.
- evidence: read
- severity: medium
- size: function
- cause: the input change is discarded before a restart click is confirmed
- confidence: sure

## Ending a recorder can wait for an unrelated readable side
- where: apps/stress/src/records.ts:22 (createRecorder)
- scenario: Use a Node PassThrough as the recorder's Writable to collect a short capture, write a record below its high-water mark, and await recorder.end() before reading back the bytes. The writable side finishes, but finished() also waits for the readable side to emit end. The caller never reaches the read, even though Recorder.end promises to resolve once its writes are flushed.
- evidence: read
- severity: low
- size: line
- cause: the stream completion check includes the readable side
- confidence: sure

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

<!-- done: 4 findings, files read: 10 -->
