## The step contract gives scenario authors the wrong clock after a simulated sleep
- where: apps/stress/src/scenario.ts:17 (Scenario.step)
- scenario: An author adds a kiosk-style sleep to a stress scenario and follows the declared requirement to sync at f * frameMs. At the sleep frame, that timestamp advances by a single frame. The kiosk workload actually rebases and increases the host timestamp by 30 minutes so the next sync exercises resuming after sleep. The interface should describe the frame order and distinguish the nominal frame time from the host timestamps a workload may feed its mix.
- evidence: read
- severity: low
- fix:
- size: line
- cause: nominal frame time documented as a required sync timestamp
- confidence: sure

## The check contract promises a hook the browser never calls
- where: apps/stress/src/scenario.ts:25 (Scenario.check)
- scenario: A scenario author puts an end-of-run assertion in check() and opens the scenario on the stress page. At the last frame, apps/stress/src/main.ts replaces and closes the scenario without calling check(), so the assertion only runs headless. The contract should state where check() runs so authors know which checks are available on the page.
- evidence: read
- severity: low
- fix:
- size: line
- cause: headless lifecycle documented as the shared lifecycle
- confidence: sure

## Files read
apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/known.ts
apps/stress/src/rng.ts
apps/stress/src/scenario.ts
<!-- done: 2 findings, files read: 5 -->
