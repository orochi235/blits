## Bursts begin one simulated frame before their scheduled start
- where: apps/stress/src/scenarios/kiosk/scenario.ts:125 (step)
- scenario: On a seeded burst frame, the startless cue takes the mix time of the preceding frame because sync has yet to run. The first rendered burst sample is already 16.67 ms into the 600 ms patch and the burst ends one frame early. The burst should start at phase zero on the scheduled frame.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/kiosk/scenario.ts
- size: line
- cause: implicit cue start before frame sync
- confidence: sure

## Hourly drift checks are charged to the kiosk step benchmark
- where: apps/stress/src/scenarios/kiosk/scenario.ts:129 (step)
- scenario: A normal one-hour headless run reaches frame 3100. The runner times `step(3100)` as workload, but that call also constructs and closes two reference mixes, probes both mixes, and compares their poses. The first default reporting window includes that oracle work in its step timings and `stepMax`, even though the harness exposes `verify` to run checks outside the timings.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/kiosk/scenario.ts
- size: function
- cause: correctness oracle inside the timed step
- confidence: sure

## Files read

apps/stress/src/scenarios/kiosk/pattern.ts
apps/stress/src/scenarios/kiosk/scenario.ts
apps/stress/src/scenarios/kiosk/view.ts

<!-- done: 2 findings, files read: 3 -->
