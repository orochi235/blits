## Seeking before a departure can leave its entrance running indefinitely
- where: apps/stress/src/scenarios/feed/scenario.ts:175 (release)
- scenario: In the browser with the panel enabled, hold and seek to just before a visible item's fade, after the item has arrived. If the host has already moved that item to `leaving`, resuming with a new arrival forks the tape before the recorded fade. The restored entrance freezes after playback and no longer has a fade to finish. Because the item has already been removed from `all`, it cannot depart again, and `release` waits forever for its handle. The stale item keeps occupying a slot in the workload cap and can remain visible as an exit after playback resumes. The host list can stay at its current position as intended, but departures it has already committed still need to finish.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: one-shot host fade can be undone independently of departure bookkeeping
- confidence: sure

## Files read

apps/stress/src/scenarios/feed/poisson.ts
apps/stress/src/scenarios/feed/scenario.ts
apps/stress/src/scenarios/feed/view.ts

<!-- done: 1 findings, files read: 3 -->
