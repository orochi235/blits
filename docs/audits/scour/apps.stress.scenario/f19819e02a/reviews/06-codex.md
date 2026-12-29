## The scenario contract gives the wrong sync timestamp for kiosk
- where: apps/stress/src/scenario.ts:17 (Scenario.step)
- scenario: A caller implements or checks the documented frame contract against the registered kiosk scenario. At its first simulated sleep, kiosk rebases and adds a host-time gap before syncing, so the timestamp supplied to the mix is no longer `f * frameMs`. The contract should describe `frameMs` as the runner's frame cadence and allow a scenario's workload to change the host timestamps.
- evidence: read
- severity: low
- size: line
- cause: runner cadence documented as the mix's sync timestamp
- confidence: sure

## The lane option documents an environment switch the stress CLI does not honor
- where: apps/stress/src/scenario.ts:36 (MakeOptions.lanes)
- scenario: A developer runs `BLITS_LANES=off npm run stress -- heatmap` to reproduce a general-path benchmark. The stress runner passes `lanes: true` when `--lanes` is absent, and the environment switch is read by the Vitest setup only. The option documentation should point stress callers to `--lanes off`.
- evidence: read
- severity: low
- size: line
- cause: test-only environment switch cited in the stress contract
- confidence: sure

## The scenario contract omits that browser playback skips the final check
- where: apps/stress/src/scenario.ts:25 (Scenario.check)
- scenario: A scenario author following the interface puts an end-of-run check in `check()` and plays the scenario in the browser. At the final frame the page closes and replaces the scenario without calling `check()`, so the check never runs. The interface should state that only the headless runner calls it and that per-frame browser checks belong in `verify()`.
- evidence: read
- severity: low
- size: line
- cause: headless lifecycle documented as a shared lifecycle
- confidence: sure

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/known.ts
apps/stress/src/rng.ts
apps/stress/src/scenario.ts

<!-- done: 3 findings, files read: 5 -->
