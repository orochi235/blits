## Close leaves body registries and the last held poses retained
- where: packages/rapier/src/physics.ts:508 (close)
- scenario: Keep a closed Physics instance reachable after running a scene with many bodies. Closing frees Rapier and empties the logs but leaves `bodies`, `driven`, `authored`, `held`, `doneAt`, and `holding` reachable through its closures, retaining body and voice state after teardown.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: teardown omits registries and cached holds
- confidence: sure

## Loading a large stored history can exceed the JavaScript argument limit
- where: packages/rapier/src/physics.ts:150 (restore)
- scenario: Prepare a seek that loads a long run of historical frame records earlier than the first resident frame. A store returning enough records to exceed the engine's argument limit makes `pushLog.unshift(...older)` throw instead of restoring the frames.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded argument spread
- confidence: sure

## Failed physics construction registers a ghost world with the transport store
- where: packages/rapier/src/physics.ts:153 (physics)
- scenario: Create a physics mix on a transport with a wrapped store, then try to create a second physics mix with the same name. The core mix constructor throws for the duplicate, but the failed driver's Pages object has already been registered. Subsequent prepares retain and restore a frame log for the failed mix, with no returned Physics to close it.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: paging registration precedes mix validation
- confidence: sure

## An in-flight prepare can restore frames after the world closes
- where: packages/rapier/src/store.ts:40 (physicsStore.load)
- scenario: Start prepare with a store that returns a world snapshot earlier than the requested time, and close the physics while the second load for that snapshot's time is pending. The loop has already captured the Pages object, so resolution calls restore and repopulates the frame log that close cleared.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts
- size: line
- cause: no liveness check after the second asynchronous load
- confidence: sure

## A paused sync overwrites the controls that produced the last moving frame
- where: packages/rapier/src/physics.ts:421 (step)
- scenario: Sync a body under a nonzero force at a fixed-step boundary between history snapshots, pause at that mix time, and change the drive to zero while syncing paused. The new zero-force sample replaces the moving frame's sample at the same time. Seek back and then forward to the boundary before another snapshot and replay can use zero force for the step that originally accelerated the body.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: frame log identifies samples solely by mix time
- confidence: sure

## Fast host frames can make the world apply a previous frame's controls
- where: packages/rapier/src/physics.ts:204 (world step)
- scenario: Run a world with stepMs 20 and sync at mix times 0, 5, 10, 15 and 20 ms. Turn on a force or kinematic goal for the frame at 20 ms. The first fixed step ends at 20 ms, but frameAt searches from 10 ms and uses the sample at 10 ms. The step instead owes the controls sampled by the 20 ms frame that took it.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: half-step lookup tolerance covers distinct host samples
- confidence: sure

## A body call shortly before a fixed-step boundary misses that step
- where: packages/rapier/src/physics.ts:203 (world step)
- scenario: With stepMs 20, sync at mix time 15 ms and queue an impulse on a present body. Sync to 20 ms. The step ending at 20 ms skips the impulse because applyLog stops at 10 ms, so the impulse takes effect at 40 ms instead of on the next step.
- evidence: read
- severity: medium
- fix: packages/rapier/src/world.ts
- size: line
- cause: half-step slack excludes calls before the step end
- confidence: sure

## Store-backed seeks can revive an authored voice that the driver no longer tracks
- where: packages/rapier/src/physics.ts:295 (holdsAt)
- scenario: Finish a voice that held a dynamic body with simulated weight zero, and play on beyond history.ms plus the retention margin with a store configured. Prepare and seek back into that voice, then make a new host call and resume. The mix restores the voice but holdsAt has removed its handle from authored, so newly sampled frames no longer place the body at its authored pose.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: authored retention uses the in-memory horizon even with a store
- confidence: sure

## A closed physics driver can accumulate body calls again through tape replay
- where: packages/rapier/src/physics.ts:365 (call)
- scenario: On a shared transport, record an impulse, seek back before it, close the physics and advance the transport past the impulse's recorded time. The closed mix remains on the transport and the recorded callback inserts the impulse into the log that close emptied. Replaying a recorded run of body additions can repopulate the log with descriptions and colliders.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: recorded body callbacks ignore closed state
- confidence: sure

## Branching discards the frame samples needed when switching back to the original branch
- where: packages/rapier/src/physics.ts:383 (step)
- scenario: Drive a body from a live input and make a taped call during that run. Seek back, make a new host call to branch, and sync once so the driver truncates its frame log. Seek back and switch to the original tape branch. The original call can replay, but its original force or goal sample is gone, so the driver samples the now-changed input and diverges from that branch's original world.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: one destructive frame log is shared by all tape branches
- confidence: sure

## A failed collider attachment leaves a partially added body in the world
- where: packages/rapier/src/world.ts:140 (applyLog)
- scenario: Use a Rapier-compatible module whose createCollider throws while adding the second collider in a body request. The rigid body and its first collider remain in the world without a driver handle. Retrying the pending step can create another rigid body, and a later drop cannot remove the orphan by the public body's key.
- evidence: read
- severity: low
- fix:
- size: function
- cause: body creation has no rollback after collider failure
- confidence: sure

## A seek listener registered on the transport can read the previous world
- where: packages/rapier/src/physics.ts:334 (physics seek listener)
- scenario: Register transport.onSeek to redraw the physics world immediately and seek back. Transport listeners run before mix listeners, so the redraw's sim.world() sees the previous live world because the driver's listener has yet to mark it stale. A read after seek returns sees the world at the target.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: world invalidation follows public transport seek notifications
- confidence: sure

## Inspecting the world subject through projections retains temporary Rapier worlds
- where: packages/rapier/src/physics.ts:201 (world step)
- scenario: Repeatedly project to a later time and probe the world subject exposed to inspection, without running physics.step between projections. Each projected state can restore a new native world via worlds.of. The driver's holding set retains these discarded projection states and their native worlds until the next live read or close.
- evidence: read
- severity: medium
- fix: packages/rapier/src/world.ts
- size: design
- cause: projected worlds use the live driver's ownership set
- confidence: likely

## Scaled quaternion keys distort the interpolated kinematic turn
- where: packages/rapier/src/channels.ts:60 (kinematic3)
- scenario: Key a facing from [0, 0, 0, 2] to [0, 1, 0, 0]. These represent the identity and a half-turn around Y after the documented normalization of keyed facings. The midpoint should be a quarter-turn, but quat().lerp uses the raw endpoints and produces a turn of roughly 53 degrees. Normalizing the interpolated output at the Rapier boundary cannot fix the angle.
- evidence: read
- severity: low
- fix:
- size: function
- cause: quaternion inputs are normalized only after interpolation
- confidence: sure

## Replaying a long tape scans and allocates the entire remaining future every frame
- where: packages/rapier/src/tape.ts:11 (standOf)
- scenario: With a store keeping the full tape, seek back through a recorded session that made a host call each frame and play it again. Each physics step builds a fresh array of all remaining call stamps merely to classify changes since the previous step. Replaying N such frames takes quadratic timestamp lookups and repeatedly allocates arrays proportional to the remaining future.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts
- size: design
- cause: full tape suffix copied for per-frame classification
- confidence: sure

## Standalone physics loses paged frame samples when given an already wrapped store
- where: packages/rapier/src/physics.ts:131 (physics)
- scenario: Reuse a HistoryStore created with physicsStore for a standalone physics mix. The standalone constructor wraps it again. The inner wrapper removes the physics frame records before the outer wrapper's registered world receives them, so prepare can load the core snapshot while silently failing to restore the pushes needed to replay from it.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: wrapping an existing wrapper creates two frame filters
- confidence: sure

## Files read

packages/rapier/src/channels.ts
packages/rapier/src/index.ts
packages/rapier/src/physics.ts
packages/rapier/src/rapier.ts
packages/rapier/src/store.ts
packages/rapier/src/tape.ts
packages/rapier/src/world.ts

<!-- done: 16 findings, files read: 7 -->
