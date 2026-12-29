## The registry allows rig and timeline sizes that exhaust memory during setup
- where: apps/stress/src/registry.ts:52 (scenarios, timeline and rig entries)
- scenario: Try the documented size flag with `stress timeline --size 100000 --frames 1` or `stress rig --size 100000 --frames 1` on a typical Node installation. Both entries pass `sizeFault` because they have no maximum. Timeline builds 30 million clips with a voice and patch per clip, and rig builds 20 million bone objects plus per-character and per-bone state, all before the first frame. Reducing the frame count cannot prevent an out-of-memory failure. The shared validation should reject workload sizes that cannot be built within the harness's supported bounds, as it already does for the other allocation-heavy entries.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/scenario.ts, apps/stress/src/scenarios/rig/scenario.ts
- size: line
- cause: missing workload size ceilings
- confidence: likely

## Idle captures advertise a workload size the scenario ignores
- where: apps/stress/src/registry.ts:31 (scenarios, idle entry)
- scenario: Run `stress idle --size 10` using the documented size flag. The registry accepts it, the capture directory and header identify size 10, and the browser likewise accepts and displays 10. The idle factory always builds one subject and one looping voice, exactly as at size 1. The registry should expose idle as fixed-size or supply a workload that honors the accepted size.
- evidence: read
- severity: low
- fix: apps/stress/src/scenario.ts, apps/stress/README.md
- size: design
- cause: fixed workload registered with unrestricted size
- confidence: sure

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/records.ts
apps/stress/src/registry.ts
apps/stress/src/rng.ts
apps/stress/src/scenario.ts

<!-- done: 2 findings, files read: 6 -->
