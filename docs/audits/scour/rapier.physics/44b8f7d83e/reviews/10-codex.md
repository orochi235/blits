## A sampling grid hides the live Rapier world between grid boundaries
- where: packages/rapier/src/physics.ts:176 (physics world patch)
- scenario: Create a simulation with the supported mix option `grid: 20`, add a body, and sync at 1000 and 1025. The mix samples patches at 1020 while its exact `now` is 1025. The world patch rejects the 1020 sample as non-current, then `read()` clears `live`. `sim.world()` becomes undefined and probing the body gives its rest pose instead of holding the simulated pose until the next grid boundary.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exact clock used to identify a sampled live read
- confidence: sure

## Setting the mix gain to zero hides the world even from physics queries
- where: packages/rapier/src/physics.ts:330 (read)
- scenario: Run a simulation until a body is moving, set `sim.mix.gain = 0`, and sync another frame. The engine still calls the stateful patch's step, but it skips the patch's pose callback at zero effective weight. The new time never reaches `seenAt`, so `sim.world()` returns undefined while the world is still stepping. Rapier queries should remain available independently of the mix's output gain.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: world-state publication depends on a weighted pose callback
- confidence: sure

## Muting the mix can reset or empty an already-running world
- where: packages/rapier/src/physics.ts:358 (step)
- scenario: Run a falling body without history for a few seconds, then call the public `sim.mix.mute({ over: 0 })` and keep syncing. Muting ends the private world voice along with the public pose and control voices. The next step cues a fresh world, and the old body-add entry has already been pruned. The live world becomes empty instead of continuing to hold and simulate the body after the voices have been muted.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: private world lifetime follows the public voice list
- confidence: sure

## A forward seek beyond the recorded run keeps applying a finished drive
- where: packages/rapier/src/physics.ts:196 (physics world patch step)
- scenario: Cue a 100 ms constant-force drive, sync the simulation through 50 ms, then seek forward to 500 ms with history and tape. The seek's world read takes steps beyond the last logged frame without sampling the controls at the destination. `frames.atStep` supplies the 50 ms frame for every unrecorded step, so the body keeps accelerating even after the drive is finished at the destination. By the frame-sampling rule, the unrecorded stretch should use the controls sampled for the new frame, so a finished drive supplies zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek reuses the latest known inputs for steps beyond recorded frames
- confidence: sure

## Cues made after close repopulate the physics driver's retired hold tracker
- where: packages/rapier/src/physics.ts:448 (body.cue)
- scenario: Close physics, then repeatedly use a retained body's still-supported `cue` with `role: sim.role` for short authored motions. Each cue remains in the driver's hold tracker even after the voice ends. The closed driver never runs the tracker again and another close returns immediately, so it retains all of those handles as long as the body is held.
- evidence: read
- severity: low
- fix:
- size: line
- cause: closed driver still registers authored holds
- confidence: sure

## A Map in Rapier body user data loses its entries and methods
- where: packages/rapier/src/snapshot.ts:7 (snapshot)
- scenario: Give a Rapier rigid-body description user data containing a Map of gameplay properties, add it through `sim.body`, then read the created body's user data. Snapshotting creates an object with `Map.prototype` but no Map internal storage. Reading its size or calling `get` throws instead of returning the captured gameplay properties.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: prototype copying cannot initialize built-in storage
- confidence: sure

## A failed force or torque application leaves earlier pushes in the world
- where: packages/rapier/src/world.ts:218 (step)
- scenario: Use a supported Rapier world wrapper in which a body method can throw transiently, for example a torque call failing once after a drive adds linear force. On the next attempt the same step adds the force again because the first addition happened outside the cleanup block. The body receives an extra push, and pushes already applied to earlier bodies in that step can also persist.
- evidence: read
- severity: low
- fix:
- size: function
- cause: cleanup begins after all force and torque calls
- confidence: sure

## A body recreated by a taped host call loses separately cued controls
- where: packages/rapier/src/physics.ts:472 (body)
- scenario: Spawn a ball inside `sim.mix.call('spawn', ...)`, then on a later frame outside that call attach a continuous force with `ball.drive(...)`. Seek back before the spawn and play forward. Replaying the spawn reuses the numeric body key but replaces the body and its controls object. The separately taped drive still targets the original controls object, while the driver's collection loop probes the replacement. The ball loses the drive once replay reaches new frames beyond the saved pushes.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: replay preserves the body key and replaces the subject identities
- confidence: sure

## Reduced-motion seeks apply the step cap once across several recorded frames
- where: packages/rapier/src/physics.ts:202 (physics world patch step)
- scenario: Run with `reduce: true`, `stepMs: 16`, `maxDt: 32`, and history snapshots every 1000 ms. Sync a falling body every 16 ms from 0 through 160, then seek to 80. Original playback took five steps by 80. Reconstructing from the snapshot at 0 sends one reduced-motion callback for the gap and the driver takes only its last two steps. The pose at 80 differs from the pose originally shown there.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: reduced motion bypasses per-frame capped reconstruction
- confidence: likely

## An unsuccessful store write drops frames needed for later seeks
- where: packages/rapier/src/physics.ts:401 (step)
- scenario: Use a paged history store whose synchronous `page` throws once, for example when a browser storage write temporarily exceeds its quota. When frames age out, the driver removes them from memory before trying the write. After storage recovers and sync resumes, those frames are never retried. A seek into that interval may still get the world snapshot from the store but replays with missing force, goal, or hold records.
- evidence: read
- severity: medium
- fix: packages/rapier/src/frames.ts
- size: function
- cause: eviction precedes successful paging
- confidence: sure

## A 3D half-turn can hand the body back spinning opposite to the authored turn
- where: packages/rapier/src/rapier.ts:195 (spin)
- scenario: A held body follows quaternion keys from `[0, 1, 0, 0]` to `[0, 0, 1, 0]`. If sampling spans that entire segment in one frame, then hands the body back before another hold replaces the measured velocity, the channel chose the positive local X arc, which is negative world X from the starting pose. Rapier derives positive world X instead. The end orientations agree but the released body spins the other way.
- evidence: read
- severity: low
- fix:
- size: function
- cause: angular velocity omits the quaternion channel's exact half-turn tie rule
- confidence: sure

## Files read

packages/rapier/src/physics.ts
packages/rapier/src/rapier.ts
packages/rapier/src/snapshot.ts
packages/rapier/src/world.ts

<!-- done: 11 findings, files read: 4 -->
