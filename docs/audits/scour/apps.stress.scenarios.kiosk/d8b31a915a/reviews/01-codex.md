## The browser kiosk advances on a synthetic frame clock
- where: apps/stress/src/scenarios/kiosk/scenario.ts:46 (host)
- scenario: Open the stress page with the kiosk selected on a 120 Hz display. Each animation callback advances the mix by 16.67 ms, so a 4-second pattern takes about 2 seconds of wall time even when no frames are dropped. The browser demo should sync to the host timestamp and let blits keep playback time. The CLI's deterministic soak needs its synthetic timestamps.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: synthetic soak clock reused in browser playback
- confidence: sure

## The browser kiosk mix has no history of its own for panel seeking
- where: apps/stress/src/scenarios/kiosk/scenario.ts:30 (kiosk)
- scenario: Open the kiosk demo and attach a panel to its already running mix. The mix was constructed without history, so unless a debug registry supplied a history default before construction, the panel cannot seek back through its playback. CLAUDE.md requires demo mixes to keep history for this purpose.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: history omitted from mix options
- confidence: sure

## A zero-frame run reports drift for a wall pattern it never cued
- where: apps/stress/src/scenarios/kiosk/scenario.ts:130 (settle)
- scenario: Run the CLI with kiosk size 0.000001 and no explicit frame count. The accepted size rounds to zero frames. The final check sets halted before stepping frame 0, which cues the clock but suppresses the first wall show. The checkpoint then compares the empty wall with a freshly cued show and reports drift. A run with no workload should report insufficient coverage, which the existing checks === 0 branch cannot do because settle always runs a checkpoint.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unconditional checkpoint after terminal stepping
- confidence: sure

## The quiet voice check accepts extra voices left behind by the workload
- where: apps/stress/src/scenarios/kiosk/scenario.ts:101 (checkpoint)
- scenario: A fade or burst regression leaves one extra active voice through the first quiet checkpoint, and later checkpoints keep the same count. The scenario records three voices as its baseline and reports success. It also accepts up to two additional voices beyond the baseline. At an hourly checkpoint the burst and fade windows have both elapsed, so only the active wall show and the independent clock loop should remain.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: observed baseline and slack replace the known quiet voice count
- confidence: sure

## Files read

apps/stress/src/scenarios/kiosk/pattern.ts
apps/stress/src/scenarios/kiosk/scenario.ts
apps/stress/src/scenarios/kiosk/view.ts

<!-- done: 4 findings, files read: 3 -->
