## Abandoned runs from another host are exempt from retention forever

- where: apps/stress/src/dirs.ts:45 (active)
- scenario: Start a benchmark on a shared run root from one fleet host and kill the worker before its cleanup runs. Once five newer runs exist, a different host still treats the abandoned directory as active solely because the hostname differs. Repeated interrupted jobs can accumulate indefinitely past the documented retention window.
- evidence: read
- severity: medium
- fix: apps/stress/src/play.ts, apps/stress/src/run.ts
- size: design
- cause: remote owner has no expiring liveness signal
- confidence: sure

## Cancelling a Restart press silently drops a pending settings edit

- where: apps/stress/src/main.ts:176 (edited)
- scenario: Change the seed while its input has focus, press down on Restart, drag off the button, and release outside it. The input's blur commits the edit during the pointer press, so the change handler skips it. Release clears the flag but no click follows, leaving the new seed displayed while the old run keeps playing.
- evidence: read
- severity: low
- fix:
- size: function
- cause: a pending edit is discarded before a restart click is confirmed
- confidence: likely

## Heatmap tiling leaves part of the canvas unpainted

- where: apps/stress/src/paint.ts:58 (fillTiles)
- scenario: Draw the default 5,000-cell heatmap in a 600 × 400 canvas at DPR 1. Tiling chooses 87 columns and 58 rows. The last row paints only 41 of its 87 slots, exposing the canvas background across the remaining 46 despite the helper's full-area fill contract.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the final row uses the full grid's column pitch despite containing fewer tiles
- confidence: sure

## A slow stderr consumer can inflate the heap measured by a long run

- where: apps/stress/src/play.ts:89 (play)
- scenario: Pipe the default kiosk run's stderr into a slow log collector on POSIX. The runner waits for the capture stream's backpressure, but progress messages keep entering Node's stderr queue. Sustained backpressure makes the queue grow across windows, and the reported heap includes the growing log backlog.
- evidence: read
- severity: low
- fix:
- size: function
- cause: progress writes ignore stderr backpressure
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
