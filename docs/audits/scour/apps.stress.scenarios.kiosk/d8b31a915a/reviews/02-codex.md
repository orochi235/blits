## The browser wall advances its own clock one fixed step per repaint
- where: apps/stress/src/scenarios/kiosk/scenario.ts:126 (step)
- scenario: Open the kiosk on a 120 Hz display. The browser calls step once per animation callback, but the kiosk syncs to frame number times 16.67 ms plus its own gap counter. The wall advances about twice as fast as elapsed time and its cues are scheduled by the same synthetic counter. The browser demo should sync to the host timestamp and drive its workload from the mix clock. The headless soak can still inject synthetic timestamps.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: shared synthetic clock for the CLI and browser
- confidence: sure

## Hourly drift checks always sample the first show
- where: apps/stress/src/scenarios/kiosk/scenario.ts:99 (checkpoint)
- scenario: Run the default 72-hour soak. Each hour contains exactly 12 swaps, which is a multiple of the three shows, and the checkpoint happens 3,100 frames into each hour. Every hourly checkpoint samples show 0. The final settle suppresses swaps and checks show 2, leaving show 1 untested throughout the run.
- evidence: read
- severity: medium
- size: function
- cause: checkpoint cadence aliases the show rotation
- confidence: sure

## The kiosk mix keeps no history for panel scrubbing
- where: apps/stress/src/scenarios/kiosk/scenario.ts:30 (kiosk)
- scenario: Open the browser kiosk and try to seek back across a completed crossfade. The scenario creates its display mix with a name and lane options only, and the stress page supplies no panel history default. The mix has no recorded past for the seek that CLAUDE.md requires browser demos to support.
- evidence: read
- severity: medium
- size: line
- cause: missing mix history and tape
- confidence: sure

## A zero-frame soak compares an unstarted wall against a running show
- where: apps/stress/src/scenarios/kiosk/scenario.ts:132 (settle)
- scenario: Run the kiosk with --size 0.000001. The positive size passes flag validation but rounds to zero workload frames. The final check halts before stepping frame 0, so it cues the clock but suppresses the first wall show. It still compares the empty wall to a playing reference and records a drift failure despite running no wall workload.
- evidence: read
- severity: low
- size: function
- cause: unconditional settle checkpoint on an unstarted scenario
- confidence: sure

## Checking the same run twice creates false drift failures
- where: apps/stress/src/scenarios/kiosk/scenario.ts:159 (check)
- scenario: Step through a short normal kiosk run and call check twice, for example to obtain the same run's findings for two consumers. The first call mutes all voices. The second advances the muted mix and compares both empty subject sets against active reference loops, adding failures after a successful first check.
- evidence: read
- severity: low
- size: function
- cause: destructive finalization runs on every check
- confidence: sure

## The fixed tile inset collapses cells on a small canvas
- where: apps/stress/src/scenarios/kiosk/view.ts:18 (draw)
- scenario: Draw the 2,000 tiles into a 40 by 40 CSS-pixel canvas. The grid has 45 columns and 45 rows, making both cell dimensions smaller than one pixel. Subtracting a full pixel makes both rectangle dimensions negative, so each fill extends back from its inset and has only about one-eightieth of its allocated cell area. The wall should keep drawing visible tiles within their cells when the canvas gets small.
- evidence: read
- severity: low
- size: line
- cause: fixed one-pixel gap exceeds the tile dimensions
- confidence: sure

## Files read

apps/stress/src/scenarios/kiosk/pattern.ts
apps/stress/src/scenarios/kiosk/scenario.ts
apps/stress/src/scenarios/kiosk/view.ts
<!-- done: 6 findings, files read: 3 -->
