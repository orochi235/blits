## The step contract promises a sync timestamp that kiosk deliberately skips
- where: apps/stress/src/scenario.ts:17 (Scenario.step)
- scenario: Play the registered kiosk scenario through its first scheduled sleep. At the sleep frame kiosk rebases, adds the simulated sleep to its host clock, and passes that adjusted timestamp to sync. A caller using the documented step contract to recover the timestamp passed to sync from the frame index and frameMs gets the wrong value from that frame onward. The interface should describe frameMs as the nominal frame interval and allow scenario-specific clock changes.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: nominal frame interval documented as an exact host timestamp
- confidence: sure

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/known.ts
apps/stress/src/rng.ts
apps/stress/src/scenario.ts

<!-- done: 1 findings, files read: 5 -->
