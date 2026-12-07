## A fixed step can use controls sampled by an earlier frame that took no step
- where: packages/rapier/src/physics.ts:204 (world patch step)
- scenario: With stepMs 16, sync at mix times 0, 9 and 16. A force sampled at 9 and removed before sync at 16 still pushes on the first step. The midpoint lookup selects the 9 ms sample, although the documented sample is the one read by the 16 ms frame, which takes the step.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame lookup uses the step midpoint
- confidence: sure

## A body call between the midpoint and end of a step takes effect one step late
- where: packages/rapier/src/physics.ts:203 (world patch step)
- scenario: With stepMs 16, sync at 0 and 12, then call impulse on an existing body and sync at 16. The 16 ms step ignores the impulse because applyLog stops before 8 ms. The impulse first affects the 32 ms step, although the first step after the call is at 16 ms. Add and drop use the same boundary.
- evidence: read
- severity: medium
- fix: packages/rapier/src/world.ts
- size: function
- cause: lifecycle cutoff shifted by half a step
- confidence: sure

## Replaying frames without taped calls replaces their recorded control samples
- where: packages/rapier/src/physics.ts:387 (step)
- scenario: Drive a body with a force that reads a live host input, run for a second, seek back, then play forward with a different input and make no calls on the mix. Every replayed frame where the tape has no call takes the live reading and overwrites the original force and goal record. The world diverges from the recorded run without a host call branching it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay detection depends on a tape operation in each frame
- confidence: sure

## A paused frame overwrites the sample used by the last completed step
- where: packages/rapier/src/physics.ts:418 (step)
- scenario: With steps and frames 16 ms apart and snapshots farther apart, push a ball through a step, pause the mix there, then turn the drive off and sync again at the same mix time. The live world still has the push, but the paused sync replaces the record for that time with zero force. Advance several steps and seek back to the paused frame. Rebuilding from the earlier snapshot applies zero force on the step that originally received the push.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: zero-step frames replace records by mix time alone
- confidence: sure

## Seeking at the history tip drops the pending authored pose
- where: packages/rapier/src/physics.ts:345 (physics seek listener)
- scenario: While an authored voice moves a body at simulation weight zero, seek to the frame the mix is already on, then resume. The held pose and velocity sampled at that frame were due to be applied on the next step. There is no later frame record, so the seek listener clears the pending hold and its previous sample. The first resumed step leaves the body under free simulation, and the following hold has no previous sample for its velocity.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending hold only recoverable from a later frame
- confidence: sure

## Older stored seeks lose authored hold tracking after a voice finishes
- where: packages/rapier/src/physics.ts:295 (holdsAt)
- scenario: With a history store, finish an authored motion and keep syncing for longer than the in-memory retention window. Prepare and seek back into that motion, where the authored voice can play again and simulation weight is zero. The driver already discarded the voice from authored, so as forward frames are sampled again it stops placing the body at the authored pose. Collisions and subsequent hand-back use the wrong physical position.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: authored handle expiration ignores paged history
- confidence: sure

## A rejected mix leaves a paging subscriber registered
- where: packages/rapier/src/physics.ts:153 (physics)
- scenario: Create a named physics mix on a transport with a wrapped store, then accidentally create another with the same name. The engine rejects the duplicate after the driver registers its subscriber. Subsequent loads still populate the failed instance's frame log, and no caller has a handle that can remove that registration.
- evidence: read
- severity: low
- fix:
- size: line
- cause: paging registration precedes mix validation
- confidence: sure

## A store load can restore frames into a world closed during the load
- where: packages/rapier/src/store.ts:40 (physicsStore.load)
- scenario: Start preparing an older seek that makes the wrapper await an additional load from a snapshot time. Close the physics mix while that second load is pending. Closing removes the subscriber and empties its frame log, but the pending continuation still invokes the captured subscriber and repopulates the closed mix's log.
- evidence: read
- severity: low
- fix: packages/rapier/src/physics.ts
- size: line
- cause: subscriber captured across an await
- confidence: sure

## Loading several hours of frame records can exceed the argument limit
- where: packages/rapier/src/physics.ts:150 (restore)
- scenario: At 60 frames per second, a store can return several hundred thousand older frame records after a few hours. Returning all records is permitted by the HistoryStore contract. Preparing a seek then expands the entire older batch as arguments to unshift and throws a RangeError on engines with a lower argument limit.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unbounded spread into unshift
- confidence: sure

## Non-unit 3D facing keys produce incorrect intermediate rotation
- where: packages/rapier/src/channels.ts:60 (kinematic3.facing)
- scenario: Key a kinematic body's facing from [0, 0, 0, 1] to [0, 0, 2, 0], which represents the same endpoint rotation as [0, 0, 1, 0] and is accepted by the driver's facing normalization. At the midpoint the existing interpolation produces about 127 degrees around Z instead of the 90-degree midpoint. Normalizing the output in aim cannot undo the erroneous weighting of the two input rotations.
- evidence: read
- severity: low
- fix:
- size: function
- cause: quaternion keys normalized after interpolation
- confidence: sure

## A seek before the world voice was cued exposes the future world
- where: packages/rapier/src/physics.ts:353 (read)
- scenario: Start a transport with history, let it run for a few frames, then add a physics mix and run until its world contains a body. Seek the transport to a frame before the physics mix's first step. The world voice is absent there, so probing WORLD never assigns seen. world() returns the world from before the seek, including the future body, because read reuses the old seen value.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: last successful probe result reused after an empty probe
- confidence: sure

## An impulse applied during world initialization can be applied again on the first step
- where: packages/rapier/src/physics.ts:203 (world patch step)
- scenario: On a transport already at time 0, create a physics mix with stepMs 16, add a body and queue an impulse. The mix first calls step after the transport syncs to 4 ms. Initialization applies both entries and sets the state's time to 4. The first fixed step at 20 uses a lower log bound of -4 ms, so it sees the impulse at 0 again and applies it a second time.
- evidence: read
- severity: medium
- fix: packages/rapier/src/world.ts
- size: function
- cause: initialization and fixed steps use overlapping log windows
- confidence: sure

## Switching tape branches can reuse controls recorded on a different branch
- where: packages/rapier/src/physics.ts:387 (step)
- scenario: After rewinding, let two branches record different drive inputs at the same mix time. Switch back to the original branch, resume before any call is due, then reach a time when that branch plays a taped call. The driver takes the sample at that time from its one frame log, which still contains the other branch's sample, even though the tape has correctly restored the original branch's voices.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: frame log keyed by time without branch identity
- confidence: sure

## Recorded calls can refill the lifecycle log after close
- where: packages/rapier/src/physics.ts:366 (call)
- scenario: On a shared transport with a tape, schedule and play a series of impulses, close the physics mix, then seek the transport back and play those frames again. The tape still invokes each callback on the closed mix, and each callback inserts into the log that close emptied. A long playback can rebuild the log even though the closed driver never steps or prunes it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: taped callback lacks a closed guard
- confidence: sure

## Syncing at rate zero erases the pending velocity of an authored hold
- where: packages/rapier/src/physics.ts:320 (holdsAt)
- scenario: Move a held body with an authored voice and pause after a frame where it moved. Sync at rate zero with the hold unchanged, then return the body to simulation and resume. The paused sample replaces the previous moving pair with two samples at the same time, so the first resumed step places the body with zero velocity instead of its pending motion.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a same-time sample replaces the previous distinct pose
- confidence: sure

## Reduced motion sends an infinite timestep to Rapier and skips body calls
- where: packages/rapier/src/physics.ts:202 (world patch step)
- scenario: Pass reduce: true, or make the inherited reduce callback return true during playback. Blits disables fixed steps and passes Infinity as dt. The driver sets the Rapier timestep to Infinity and computes the log cutoff as negative Infinity, so pending add, drop and impulse calls are skipped while the world is stepped with an invalid timestep.
- evidence: read
- severity: high
- fix:
- size: function
- cause: animation snap sentinel used as an integration interval
- confidence: sure

## A tag assigned the physics role only holds the displayed body
- where: packages/rapier/src/physics.ts:468 (Body.cue)
- scenario: Set roles: ['physics'] on the driver options and cue an authored pose with tags: [sim.role] at simulation weight zero. The engine puts the voice in the physics role, but the driver tests only the literal role field on the spec. The voice moves the display while Rapier's body keeps simulating, so collisions and hand-back use the wrong pose. The deprecated locus alias uses the same engine normalization and has the same problem.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: authored tracking ignores role normalization
- confidence: sure

## Files read

packages/rapier/src/channels.ts
packages/rapier/src/index.ts
packages/rapier/src/physics.ts
packages/rapier/src/rapier.ts
packages/rapier/src/store.ts
packages/rapier/src/tape.ts
packages/rapier/src/world.ts

<!-- done: 17 findings, files read: 7 -->
