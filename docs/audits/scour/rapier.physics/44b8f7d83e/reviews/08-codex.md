## A seek under reduced motion can drop steps that originally ran
- where: packages/rapier/src/physics.ts:202 (physics, world patch step)
- scenario: Run with reduce enabled, stepMs 16, maxDt 48, and history snapshots 250 ms apart. Sync through several 48 ms frames, then seek to the end of the third frame. Playback can take three steps in each frame. When history rebuilds from the preceding snapshot with one reduced-motion step callback, the driver caps the entire interval at three steps, losing the steps from earlier frames in that interval.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: Reduced-motion catch-up caps the whole reconstruction as one frame
- confidence: likely

## Muting the mix discards the running simulation and the driver silently starts a new world
- where: packages/rapier/src/physics.ts:358 (physics, step)
- scenario: Sync a falling body for several frames and call sim.mix.mute() to clear the mix's voices. This also ends the private world voice. At the next sync the driver cues a fresh world. With history still covering the body's add, the body is created at its original pose with its original velocity. Once that add has been pruned, the new world starts without the body. Either way the running world is lost, and the body pose voice that mute removed is never restored.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: The private world lifetime is tied to a voice affected by mix-wide mute
- confidence: sure

## Deferred world creation reads later edits to the gravity option
- where: packages/rapier/src/physics.ts:120 (physics)
- scenario: Pass a mutable array [0, -9.81] as gravity, then reuse it for a second simulation by setting its y component to zero before either simulation syncs. The first simulation also gets zero gravity because it holds the array until its world patch initializes. A later fresh initialization can similarly read a different value for the same simulation.
- evidence: read
- severity: low
- fix:
- size: line
- cause: Constructor retains mutable gravity input until patch state creation
- confidence: sure

## A mix grid hides the simulated pose between grid boundaries and can feed stale controls to steps
- where: packages/rapier/src/physics.ts:178 (physics, world patch)
- scenario: Use grid: 20 and stepMs: 10, and sync at 0, 15, and 21 ms. At 21 ms the world patch is sampled at 20 ms, so its equality check against m.now rejects the live state. The driver clears live and world() returns undefined while the pose falls back to its rest. Independently, the frame at 15 ms was logged as having reached fixed step 1 even though the sampled clock was still at zero. The first step run at the 21 ms sync can then use the controls logged at 15 ms instead of those read for the sync that took it.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: The driver uses the raw mix clock for identifying samples and indexing steps
- confidence: sure

## Recreating a body inside a taped call disconnects separately cued drives
- where: packages/rapier/src/physics.ts:440 (physics, body)
- scenario: Create a body inside sim.mix.call as in the transport test, keep the returned body, and call its drive method from a later host frame outside the spawn callback. Seek back before the spawn, then replay through both calls. The spawn keeps its numeric key but makes a new controls subject. Replaying the separate drive cue targets the original controls, while the driver's bodies map now contains only the new body for that key. The drive can still appear in the mix, but pushes from it are no longer sampled.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: A replay preserves the physics key but replaces the mix subject identity
- confidence: sure

## Rapier body metadata copied from a Map loses its entries and methods throw
- where: packages/rapier/src/snapshot.ts:7 (snapshot)
- scenario: Build the descriptor with Rapier's setUserData(new Map([['kind', 'player']])) and add it through sim.body. The copied descriptor supplies Rapier with an object inheriting Map.prototype but with no Map storage. Reading the live rigid body's userData and calling get('kind') throws instead of returning 'player'.
- evidence: read
- severity: low
- fix:
- size: function
- cause: Prototype copying omits built-in collection state
- confidence: likely

## Direct world edits can survive a seek through a later snapshot
- where: packages/rapier/src/world.ts:90 (copy)
- scenario: With history enabled, use the live Rapier body to move a stationary body to x = 5, then sync long enough to take a history snapshot of that pose. Seek backward to a frame after that snapshot. The restored world still has the body at x = 5 because the snapshot recorded the live edit. The public world() documentation says a direct change is lost at the next seek.
- evidence: read
- severity: low
- fix: packages/rapier/src/physics.ts, packages/rapier/README.md
- size: line
- cause: The seek contract overlooks direct edits already captured in snapshots
- confidence: sure

## A throwing cue can leave an invisible body in the simulation
- where: packages/rapier/src/physics.ts:432 (physics, body)
- scenario: Use a reduce callback that can temporarily throw, as in the engine's lifecycle and callback tests. Call sim.body while the callback throws. The driver has already logged the body addition when the simulated voice's cue asks reduce and fails. Let reduce recover and sync. The failed addition creates a rigid body and its colliders, even though the caller received no Body and has no corresponding pose voice or driver handle to drop it. Retrying the addition creates a second body.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: The world addition is committed before the simulated cue can fail
- confidence: sure

## Files read

packages/rapier/src/physics.ts
packages/rapier/src/rapier.ts
packages/rapier/src/snapshot.ts
packages/rapier/src/world.ts

<!-- done: 8 findings, files read: 4 -->
