## Rewinding can invert timing's host-time stretches
- where: src/engine/marks/timing.ts:302 (work)
- scenario: On a taped 1× mix synced at 0, play a voice from mix time 50 to 150 and sync through 200. Set the mix rate to -1 and sync at host time 300, back to mix time 100. Ask for the voice's timing. The start behind the current playhead goes through the moved offset (50 + 200 = 250), while the end ahead of it goes through the original play history (150). This can give `plays`, `shows` and subject stretches with `from: 250, to: 150`. Each stretch should bound when the passes were played or will play, in chronological host order.
- evidence: read
- severity: medium
- fix: src/engine/marks/stamp.ts
- size: design
- cause: independent point stamps mix different runs of the clock
- confidence: sure

## The debugger misplots a mark announced as now on the forward leg of a drive
- where: src/engine/marks/within.ts:39 (marksWithin)
- scenario: Sync a taped 1× transport at 0 and 100, ramp to -1 over 200 ms, and sync at host time 150. The mix reads 137.5. Call `m.announce('beat')` and ask the debugger for marks around mix time 137.5. It dates the mark at host time 150 but computes its mix time by feeding the underlying pace position minus the drive origin (37.5) into the drive as wall time, placing it at about 130.47 and omitting it from the requested window. It should plot the mark at the current mix time, 137.5.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: design
- cause: announcement pace positions and drive wall times share a field
- confidence: sure

## Timing uses the transport's current ramp rate for a cue that opens after the ramp
- where: src/engine/marks/timing.ts:104 (work)
- scenario: Sync at 0 at 1×, schedule a unit-rate voice of duration 400 at mix time 300, and ramp the mix to 2× over 100 host ms. Ask for the pending voice's timing before the next sync. Its opening is after the ramp, but `paceAt` uses the instantaneous transport rate and active ramp at the time of the query, so timing reports rate 1 and an undefined pass. The voice opens at 2× and plays 200-host-ms passes.
- evidence: read
- severity: medium
- fix: src/engine/marks/course.ts
- size: function
- cause: pending rate and ramp are sampled at the query time
- confidence: sure

## Files read

src/engine/marks/listed.ts
src/engine/marks/stamp.ts
src/engine/marks/timing.ts
src/engine/marks/within.ts
<!-- done: 3 findings, files read: 4 -->
