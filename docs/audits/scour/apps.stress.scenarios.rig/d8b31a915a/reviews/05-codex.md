## Short runs lose in-run checkpoints to duplicate draws
- where: apps/stress/src/scenarios/rig/scenario.ts:37 (rig)
- scenario: Run 30 frames with the headless runner. Every duplicate among the 30 random draws is discarded by the Set, so only about 19 distinct frames are checked on average even though all 30 are available. A pose error confined to one of the omitted frames can escape both the in-run checks and the checks after the run.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: checkpoint selection samples with replacement
- confidence: sure

## Checking the same completed run again alters the first report
- where: apps/stress/src/scenarios/rig/scenario.ts:270 (check)
- scenario: A caller retains the findings from check() and calls check() again on the same completed run, as the stress suite does for kiosk scenarios. Rig advances another 30 checkpoints and mutates the returned array in place. If the run exceeded either failure cap, a second overflow summary is appended even when no new failures occur, changing the report the caller already received.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: final verification and result assembly run again on each call
- confidence: sure

## A small crowd leaves the right side of a wide canvas empty
- where: apps/stress/src/scenarios/rig/view.ts:42 (draw)
- scenario: Open the browser rig at size 0.1 on a 1200-by-250 canvas. With one character the grid still chooses two columns, draws the character centered at x=300, and leaves the second column empty. With one character the grid should have one column centered at x=600.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: column count is uncapped by character count
- confidence: sure

## Files read

apps/stress/src/scenarios/rig/clips.ts
apps/stress/src/scenarios/rig/expect.ts
apps/stress/src/scenarios/rig/scenario.ts
apps/stress/src/scenarios/rig/view.ts

<!-- done: 3 findings, files read: 4 -->
