## Pruning run directories can delete unrelated files with a matching name
- where: apps/stress/src/dirs.ts:35 (prune)
- scenario: An old regular file named `2026-12-01-120000-<scenario>-s10-0` in a custom run root ranks past retention → the next run deletes the file even though pruning is for run directories.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: no directory type check
- confidence: sure

## Wide finite reading ranges produce invalid grid colors
- where: apps/stress/src/grid.ts:43 (drawGrid)
- scenario: A fallback scenario writes readings `-1e308`, `0`, and `1e308` → the span becomes infinity, collapsing the midpoint to black and producing an invalid color for the high reading, which reuses the last fill style instead of drawing white.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: normalization overflows
- confidence: sure

## The demo advances a separate clock while the panel pauses or seeks the mix
- where: apps/stress/src/main.ts:98 (tick)
- scenario: Open the timeline with `?panel` and pause its mix → the page still increments its own frame counter, feeds frame-driven timeline actions and eventually replaces the mix at the old run deadline. Seeking the mix also leaves the host frame counter on its old schedule. The demo should follow the mix clock and panel controls, as required by CLAUDE.md.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenario.ts, apps/stress/src/scenarios/timeline/scenario.ts
- size: design
- cause: animation loop owns playback time
- confidence: sure

## Browser catch-up steps run before prior frames' completion handlers
- where: apps/stress/src/main.ts:102 (tick)
- scenario: Run the feed or deck at 30 Hz or miss a repaint → two or more simulated frames run in one callback, so a `done.then` continuation from the first frame cannot update scenario state before the next frame. The headless runner and these scenarios' tests allow those continuations between frames.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synchronous catch-up loop
- confidence: sure

## A rejected scenario switch leaves the old scenario paired with the new size
- where: apps/stress/src/main.ts:42 (start)
- scenario: While playing heatmap at size 5, clear the required seed field and select kiosk → startup fails and restores the heatmap picker but leaves the size set to 72. Re-enter the seed and the page starts a size-72 heatmap, although the attempted kiosk switch was rejected.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: eager size overwrite with partial rollback
- confidence: sure

## Invalid pending controls stop the current demo at its next loop boundary
- where: apps/stress/src/main.ts:117 (tick)
- scenario: Clear the required seed during the idle demo and leave it empty → after frame 599, automatic restart repeatedly revalidates the invalid seed, while the finished demo never advances again. The refused edit should leave the running demo looping with its last accepted settings.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: automatic restart uses uncommitted controls
- confidence: sure

## The page starts kiosk even when its calculated frame count is infinite
- where: apps/stress/src/main.ts:62 (start)
- scenario: Enter `1e308` for kiosk size → the number input accepts it and kiosk uses its fixed-size wall, then `defaultFrames` overflows to infinity. The page plays without a restart deadline while the CLI refuses that frame count.
- evidence: read
- severity: low
- fix:
- size: function
- cause: browser bypasses shared frame count validation
- confidence: sure

## A slow run can be pruned before its next heartbeat
- where: apps/stress/src/play.ts:77 (play)
- scenario: A long run's heartbeat interval is 1,000 frames, and a loaded machine takes over ten minutes to finish that batch. With four newer runs in the same root, another start prunes the active directory. The original run then fails on its next touch or while writing findings.
- evidence: read
- severity: medium
- fix: apps/stress/src/dirs.ts, apps/stress/src/run.ts
- size: design
- cause: frame-count heartbeat with a wall-time expiry
- confidence: sure

## A teardown throw replaces the original run failure
- where: apps/stress/src/run.ts:78 (run)
- scenario: A registered scenario throws from `step`, then its `close` also throws while cleaning up the failed state → stream shutdown still runs, but the caller receives the cleanup exception in place of the original step error.
- evidence: read
- severity: low
- fix:
- size: function
- cause: cleanup throw escapes the finally block
- confidence: sure

## An empty root flag reaches mkdir instead of being rejected as invalid
- where: apps/stress/src/flags.ts:35 (parse)
- scenario: Pass `--root ""`, for example from an unset shell variable quoted in a script → parsing succeeds and the runner attempts to create an empty path instead of reporting an invalid flag and returning usage exit status 2.
- evidence: read
- severity: low
- fix:
- size: line
- cause: root rule accepts an empty path
- confidence: sure

## Digest reports an empty or headerless file as a successful zero-record run
- where: apps/stress/src/digest.ts:21 (digest)
- scenario: Digest a zero-byte frames file left by an interrupted run, or a copied file containing a single frame record with no header → the first line is silently discarded and the command reports zero records. It should identify the missing run header.
- evidence: read
- severity: low
- fix:
- size: function
- cause: blindly discards the first line
- confidence: sure

## Files read
apps/stress/src/app.css
apps/stress/src/digest.ts
apps/stress/src/dirs.ts
apps/stress/src/flags.ts
apps/stress/src/grid.ts
apps/stress/src/main.ts
apps/stress/src/play.ts
apps/stress/src/registry.ts
apps/stress/src/run.ts
apps/stress/src/scenario.ts
<!-- done: 11 findings, files read: 10 -->
