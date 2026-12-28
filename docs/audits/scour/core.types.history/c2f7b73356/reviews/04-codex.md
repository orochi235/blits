## Loading only the documented baseline can lose the state of an earlier paused frame
- where: src/types/history.ts:59 (HistoryStore.load)
- scenario: Keep a stateful voice with history.every set to 0. It has a snapshot before time 100. Pause at 100, sync one frame without reading the subject, then probe and record a changed snapshot in a later frame at 100. Resume and run far enough for both snapshots and those frames to leave memory. A store following the documented rule returns the snapshot at 100 and omits the baseline before 100 when asked to load 100. A numbered read of the earlier paused frame after prepare(100) must exclude the later snapshot by sequence and has no earlier snapshot to restore. Keeping every record at the selected timestamp does not preserve the baseline for every frame at that timestamp.
- evidence: read
- severity: medium
- fix: src/types/transport.ts, src/types/mix.ts
- size: design
- cause: timestamp-only baseline can come after a frame's sequence cutoff
- confidence: likely

## Hold.canStep documents a false result before sync for an accepted zero step
- where: src/types/watch.ts:342 (Hold.canStep)
- scenario: Hold a newly constructed listed mix before its first sync and ask canStep(0). The result is true because the engine accepts a zero step as a no-op before checking whether the clock has synced. The documented unconditional false result before first sync gives a debugger the wrong contract for the same input.
- evidence: read
- severity: low
- fix:
- size: line
- cause: omitted zero-step exception
- confidence: sure

## A held step can advance several engine frames
- where: src/types/watch.ts:337 (Hold.step)
- scenario: Record a rate change at mix time 200, sync past it, take a hold, seek to 100, and call step(200), as in the held rate-change test. The step calls syncChecked to cross the recorded rate change, then moves again to reach 300. A debugger gets one watch delivery visit, but engine frames can advance more than once, contrary to the documented one-frame guarantee.
- evidence: read
- severity: low
- fix:
- size: line
- cause: engine frames and watcher visits are described as the same thing
- confidence: sure

## Cloned makes SharedArrayBuffer methods optional
- where: src/types/watch.ts:268 (Cloned)
- scenario: Inspect a pose channel holding a SharedArrayBuffer, the buffer used in the shared-memory copy tests. The watcher gets a real independent SharedArrayBuffer and can slice its bytes. Cloned falls through to the general object mapping, so TypeScript requires an undefined check for slice and rejects assigning the snapshot buffer to a helper that takes SharedArrayBuffer.
- evidence: read
- severity: low
- fix:
- size: line
- cause: SharedArrayBuffer missing from the preserved native buffer types
- confidence: sure

## Transport catch-up documentation omits the history required by frames
- where: src/types/transport.ts:30 (TransportOptions.catchUp)
- scenario: A host following the option's instruction calls transport({ catchUp: 'frames' }) to inspect another host's mix. With the default empty registry history, transport construction throws in checkedCatchUp before a mix can join. The option needs to tell the host that the transport must keep history, since this is the configuration where it has to be enabled.
- evidence: read
- severity: low
- fix:
- size: line
- cause: omitted construction prerequisite
- confidence: sure

## Timing documents subject-only plays even when no requested subject is reached
- where: src/types/timing.ts:10 (TimingOptions.subjects)
- scenario: Cue a 400 ms voice targeting subject B alone and ask timing for subject A. The result has no subjects and state 'never', but work falls back to the voice's full pass interval for plays and derives elapsed from that interval. A scheduler reading plays as the documented subject-only answer gets an interval for a subject that the voice never reaches. The timing tests explicitly keep plays for a target that takes nobody, so the public description needs to explain the fallback.
- evidence: read
- severity: low
- fix:
- size: line
- cause: undocumented fallback for an empty set of reached subjects
- confidence: sure

## Files read

src/types/history.ts
src/types/timing.ts
src/types/transport.ts
src/types/watch.ts

<!-- done: 6 findings, files read: 4 -->
