## A sampling grid makes the live Rapier world disappear between grid boundaries
- where: packages/rapier/src/physics.ts:178 (physics world patch)
- scenario: Use `grid: 50` and sync at 0, 16 and 32 ms. The world patch sees the rounded timestamp 0, but its publishing guard compares that timestamp with the exact clock. The subsequent read rejects `seenAt` from the last grid boundary and clears `live`. The world query should keep returning the last sampled Rapier world between ticks.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exact and sampled clock comparison
- confidence: sure

## Quantized catch-up steps read controls from frames that took no steps
- where: packages/rapier/src/physics.ts:397 (physics.step)
- scenario: Set `grid: 50` and `stepMs: 10`, then sync at 0, 16, 32 and 51 ms with a force that changes at the first grid boundary. The last sync runs five Rapier steps. The log indexes the earlier frames as having reached steps 1 and 3 on the exact clock, so those steps use the earlier, pre-boundary force instead of the force sampled by the frame that runs them.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame step count uses unsampled time
- confidence: sure

## A reduced-motion seek applies the step cap once across several recorded frames
- where: packages/rapier/src/physics.ts:204 (physics world patch step)
- scenario: Use reduced motion, `stepMs: 16`, `maxDt: 48` and a history snapshot interval of 250 ms. Sync a falling body every 16 ms through 240 ms, then seek to 192 ms. When reconstructed from the initial copy, the reduced-motion callback caps the whole gap at three steps. The original run reached 192 ms over twelve steps, none of which exceeded its frame's cap.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: reconstruction loses per-frame step budgets
- confidence: likely

## A replayed spawn stops sampling controls from the original body handle
- where: packages/rapier/src/physics.ts:472 (physics.body)
- scenario: Spawn a ball inside `sim.mix.call('spawn', ...)`, save the returned body, and cue a drive on that body in a later host call. Seek back before the spawn and play through both calls. The spawn reuses the numeric key but makes a new body and controls object. The later taped drive still names the original controls object, while `step` probes only the replacement in `bodies`. The ball loses its drive on replay.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: replay preserves keys but replaces subject identities
- confidence: sure

## Replaying a host spawn after closing physics raises an asynchronous error
- where: packages/rapier/src/physics.ts:429 (physics.body)
- scenario: On a shared transport with a tape, spawn a body inside a recorded `sim.mix.call`, close the physics, then seek the transport back and play through the call. The transport still replays the enclosing callback on the original mix. Its `sim.body` reaches `open()` and throws, and the tape reports the error on a microtask. Replaying the closed driver's calls should leave the shared transport's remaining mixes running quietly.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: nested replay bypasses the closed-driver guard
- confidence: sure

## Stepping before the first sync can discard the first frame's force
- where: packages/rapier/src/physics.ts:362 (physics.step)
- scenario: With `stepMs: 16` and zero gravity, add a dynamic ball and a constant force drive. Call `sim.step()` before the first sync, then sync at 0 and 16 ms. The pre-sync call logs a frame whose step number is NaN and whose controls read their rests. At the first real step, the frame lookup can select that entry because NaN is never less than the requested step. The first integration uses no force instead of the drive sampled at 16 ms.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unsynced frame enters ordered step log
- confidence: sure

## Files read
packages/rapier/src/physics.ts
packages/rapier/src/rapier.ts
packages/rapier/src/snapshot.ts
packages/rapier/src/world.ts

<!-- done: 6 findings, files read: 4 -->
