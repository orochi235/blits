## Hourly verification runs inside the measured step and primes the wall read
- where: apps/stress/src/scenarios/kiosk/scenario.ts:129 (step)
- scenario: Run kiosk headless with its default 3,600-frame recording windows. At frame 3,100, the recorded step includes creating and closing two reference mixes, probing their subjects and the live subjects, and counting voices. That frame can inflate the recorded step maximum, and the live wall probes run before the timed pull. The harness exposes verify() to run checks after both measurements.
- evidence: read
- severity: medium
- size: function
- cause: checkpoint called inside step instead of the verification hook
- confidence: sure

## A burst is already one frame into its envelope on its scheduled start frame
- where: apps/stress/src/scenarios/kiosk/scenario.ts:125 (step)
- scenario: On the first seeded burst frame, the running mix last synced at the preceding frame. Cueing without a start timestamp uses that preceding sync as the voice start, then syncing the scheduled frame samples the burst at about 16.67 ms. Its first displayed multiplier is about 1.044 and it runs out a frame early. The scheduled frame should sample phase 0 and the neutral multiplier of 1.
- evidence: read
- severity: low
- size: line
- cause: burst inherits the previous sync timestamp
- confidence: sure

## Files read

apps/stress/src/scenarios/kiosk/pattern.ts
apps/stress/src/scenarios/kiosk/scenario.ts
apps/stress/src/scenarios/kiosk/view.ts

<!-- done: 2 findings, files read: 3 -->
