## A nested read ends the outer step's send suppression
- where: src/engine/fold/contribution.ts:556 (tick), src/engine/fold/contribution.ts:237 (contribution)
- scenario: Seek back across a fixed-step patch's already-delivered events. During a reconstructed step whose count is covered by the send log, have the callback probe another subject whose own stateful patch steps, then send the outer event. The inner step restores the horizon to the mix seek time, discarding the outer step's infinite suppression horizon. If a handle seek had moved the grid so that the outer step's stamp is after the mix seek time, the event is emitted again although its count was covered. The outer horizon should survive the nested read.
- evidence: read
- severity: medium
- size: function
- cause: nested step restores the default horizon instead of its caller's horizon
- confidence: sure

## The rest fold can mix a cached patch output with a different weight
- where: src/engine/fold/contribution.ts:829 (read)
- scenario: Probe a subject from a callback so its delta is cached but its rest answer is unstamped. Use an off-lane patch that returns the channel rest at weight 1 and a nonrest value at weight 0.5. Change the signal's input, then ask atRest for that subject at the same mix time. The dry fold weighs it at 0.5 and uses the delta computed at weight 1, so it can report rest while a normal fold recomputes the nonrest delta.
- evidence: read
- severity: medium
- size: function
- cause: dry cache bypasses the custom patch's weight check
- confidence: sure

## A failed state initializer consumes the pending rebuild
- where: src/engine/fold/contribution.ts:40 (rebuild)
- scenario: Probe a stateful voice, seek its handle with the default state policy, and let the state factory throw once during the next probe. At the same mix time retry with the factory working. When the seek changed the origin, the seek mismatch can incidentally retry the rebuild. For a seek to the current elapsed position, the origin stays put, so the retry can reuse the old state because the failed call already set held.rebuilt to the new generation. A rebuild should stay pending until its state has been initialized successfully.
- evidence: read
- severity: medium
- size: function
- cause: rebuild generation and send bookkeeping committed before the user callback
- confidence: sure

## Capped fixed-step reconstruction treats unprobed frames as subject samples
- where: src/engine/fold/contribution.ts:510 (tick)
- scenario: Use a demand-driven off-lane patch with a per-subject counter, stepMs 10, maxDt 20, and history snapshots 250 ms apart. Probe the subject at 0 and 100 ms, syncing every 10 ms, then play past 100 ms and seek back to it. Live play runs two steps at the 100 ms probe. Reconstruction from the initial copy can run ten because it applies the cap once per transport frame even on frames where this subject was never probed.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/history/seek/seek.ts
- size: design
- cause: transport frame times stand in for per-subject step history
- confidence: sure

## A dry rest fold can weigh a subject with another subject's historical host
- where: src/engine/fold/contribution.ts:829 (read)
- scenario: Project a history-enabled mix with subject-specific recorded host touches and a weight signal that reads a host field. Within the projection, read subject A from a callback so its delta is cached without a rest stamp, then read B through the same voice. Ask atRest for A at that time. The dry fold fills the shared setting's state and time for A but leaves its host set to B's historical view, so the signal can give A the wrong weight and change whether it appears at rest.
- evidence: read
- severity: medium
- size: line
- cause: dry setting setup omits the per-subject host
- confidence: sure

## Files read

src/engine/fold/contribution.ts
src/engine/fold/step-sends.ts

<!-- done: 5 findings, files read: 2 -->
