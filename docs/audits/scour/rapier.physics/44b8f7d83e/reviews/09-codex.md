## Seeking under reduced motion drops steps that played in separate frames
- where: packages/rapier/src/physics.ts:201 (physics world patch step)
- scenario: Use `reduce: true`, `stepMs: 16`, `maxDt: 48`, and history with the default 200 ms snapshot interval. Sync a falling body at 0, 16, 32, 48, 64, 80, and 96 ms, then play beyond 96 and seek back to it. Restoring from the initial snapshot gives the reduced-motion callback one gap of 96 ms, so it runs only the final three of the six steps that originally played. The restored body should have the same position and velocity as it did at 96 ms.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: catch-up cap applied to a reconstructed gap instead of each recorded frame
- confidence: likely

## Dropping a body after closing its physics can change the transport's tape
- where: packages/rapier/src/physics.ts:460 (body drop)
- scenario: On a shared transport with a tape, close the physics, seek back while another mix keeps playing, and call `body.drop()` during cleanup. It still makes a host call on the shared tape, which can branch away from future calls for the other mix. The world log write is skipped, but the closed driver's teardown call should leave the tape alone.
- evidence: read
- severity: medium
- fix: packages/rapier/test/teardown.test.ts
- size: line
- cause: closed guard runs inside the taped callback
- confidence: sure

## A sampling grid makes the live world disappear between grid boundaries
- where: packages/rapier/src/physics.ts:178 (physics world patch)
- scenario: Create a physics mix with `grid: 16` and `stepMs: 16`, add a body, then sync at 0, 16 and 17 ms. The world patch is sampled at 16 ms on the last sync, but `read()` only accepts a state stamped with the exact mix time of 17 ms. `sim.world()` returns undefined even though it should still expose the world as of the last grid boundary.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exact clock compared with sampled timestamp
- confidence: sure

## A negative mix rate leaves the world at the latest forward step
- where: packages/rapier/src/physics.ts:198 (physics world patch step)
- scenario: Run a falling ball with history until 480 ms, set `sim.mix.rate = -1`, and sync another 160 ms of host time. The mix clock runs back to 320 ms, but no step restores the physics state at 320 ms. The world still shows the later pose, unlike a seek to 320 ms.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: reverse clock movement has no world restore path
- confidence: sure

## Replaying a spawn inside a host call disconnects drives added after the call
- where: packages/rapier/src/physics.ts:440 (physics body)
- scenario: Spawn a ball in `mix.call`, then outside that call cue a lasting force on it with `ball.drive`. Play forward, seek back before the spawn, and replay forward. The spawn reuses the physics key but replaces its controls subject. The taped drive still targets the original controls, which `step()` no longer probes, so the ball loses its force.
- evidence: read
- severity: medium
- fix: packages/rapier/test/transport.test.ts
- size: design
- cause: body key reused without preserving subject identity
- confidence: sure

## Muting the mix can erase bodies from the underlying simulation
- where: packages/rapier/src/physics.ts:358 (physics step)
- scenario: Run a physics mix without history long enough to prune its initial add entries, then call `sim.mix.mute()` and keep syncing until the fade finishes. The internal world voice is muted along with the visible voices. When it completes, `step()` cues a fresh world, and the added bodies are absent even though nobody called `body.drop()`.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: internal world state has the lifecycle of a public mix voice
- confidence: likely

## Seeking to an earlier paused frame can show a world cued in a later frame
- where: packages/rapier/src/physics.ts:330 (physics read)
- scenario: Join a taped transport while it is paused. Keep a frame before the first `sim.step()`, then initialize the world and advance through more paused host frames. Seek by frame number back to the frame before the world's cue. The cue is parked, with a pending handle, and the old `seenAt` still equals the paused mix time. A subsequent `sim.world()` can return the future world even though the target frame had none.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cached world identified by time and completion state alone
- confidence: sure

## Files read

packages/rapier/src/physics.ts
packages/rapier/src/rapier.ts
packages/rapier/src/snapshot.ts
packages/rapier/src/world.ts

<!-- done: 7 findings, files read: 4 -->
