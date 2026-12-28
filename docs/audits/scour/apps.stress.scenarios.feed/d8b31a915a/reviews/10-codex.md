## Branching after a debug seek can strand restored entrance voices
- where: apps/stress/src/scenarios/feed/scenario.ts:175 (release)
- scenario: In the browser with the debug panel, let an item finish its departure and be dropped. Seek back to when its entrance was frozen and the item had not departed, then let the next arrival fork the tape. The seek restores the frozen entrance, and the fork cuts off its recorded fade and drop. The item is already gone from both `all` and `leaving`, so neither `depart` nor `release` can retire that voice on the new branch. The restored voice keeps its absent item alive and counts toward the voice budget until the scenario closes. The host list can stay at its current state while the restored voice is retired when playback branches.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: restored voice lifetime outlives host departure tracking
- confidence: likely

## Small feed sizes can discard ordinary arrival bursts while the list is below target
- where: apps/stress/src/scenarios/feed/scenario.ts:200 (advance)
- scenario: Run the supported size 0.05 used by the feed test. The target is 20 and the combined capacity is 23. At the start of a frame with 19 live items and four still fading from the last 12 frames, even a sampled batch of one arrival is discarded. Four departures in that window are an ordinary Poisson burst at five departures per second. The frame never applies that arrival even if a fade completes on its sync, so fade occupancy can throttle the benchmark's arrival workload while the live list is below its target.
- evidence: read
- severity: low
- fix:
- size: design
- cause: a shared capacity sized from mean fade occupancy caps admission before release
- confidence: sure

## Files read

apps/stress/src/scenarios/feed/poisson.ts
apps/stress/src/scenarios/feed/scenario.ts
apps/stress/src/scenarios/feed/view.ts

<!-- done: 2 findings, files read: 3 -->
