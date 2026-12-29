## The step contract gives the wrong sync timestamp for kiosk runs
- where: apps/stress/src/scenario.ts:17 (Scenario.step)
- scenario: Play the kiosk workload through frame 1500, its first simulated sleep. It rebases and calls sync with a host timestamp that includes the sleep gap. The interface promises sync at exactly f * frameMs, so an observer using that contract supplies the wrong host timestamp. The contract should distinguish nominal frame time from the scenario's sync timestamp.
- evidence: read
- severity: low
- fix:
- size: line
- cause: a nominal frame timestamp is documented as the actual sync argument
- confidence: sure

## The scenario contract omits the microtask checkpoint required by completion checks
- where: apps/stress/src/scenario.ts:22 (Scenario.verify)
- scenario: A custom runner loops synchronously through step, read and verify on the deck scenario, then awaits check. Once a build finishes, later frames exhaust the done watcher's grace period before the promise reaction can run, producing a false failure. Both built-in runners yield after verify, and the interface should require the same between frames.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the frame protocol omits promise delivery
- confidence: sure

## The lane option points stress callers to an environment variable the CLI ignores
- where: apps/stress/src/scenario.ts:36 (MakeOptions.lanes)
- scenario: Run BLITS_LANES=off npm run stress -- idle --frames 1. The documented comparison suggests this selects the general path. The variable is read by the test setup, while the CLI defaults an omitted --lanes flag to true and sends true to the scenario. The option documentation should identify --lanes off as the stress control and scope the environment variable to the tests.
- evidence: read
- severity: low
- fix:
- size: line
- cause: a test-only environment setting is presented in the stress option contract
- confidence: sure

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/known.ts
apps/stress/src/rng.ts
apps/stress/src/scenario.ts

<!-- done: 3 findings, files read: 5 -->
