## A refused close tears down physics while leaving the mix registered
- where: packages/rapier/src/physics.ts:445 (close)
- scenario: A drive patch calls `sim.close()` while being sampled → the wrapper marks itself closed, frees its worlds and clears its history and subscriptions before `m.close()` refuses the mutation inside a read. Catching the error and removing the offending patch leaves a registered mix with permanently disabled physics. The refusal should leave the simulation usable.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: destructive teardown precedes the mix's read guard
- confidence: sure

## Unlisted physics picks up the debugger's default history when it has a store
- where: packages/rapier/src/physics.ts:114 (physics)
- scenario: Enable the debugger with a default history store, then construct a standalone physics mix with `listed: false` and no history option → physics wraps the debugger's store and passes it as explicit history, causing the unlisted mix to record and page history. `MixOptions.listed` promises to skip the default history in this case.
- evidence: read
- severity: low
- fix:
- size: line
- cause: debugger history fallback ignores listed
- confidence: sure

## Seeking under reduced motion loses recorded steps when maxDt is set
- where: packages/rapier/src/physics.ts:183 (physics world patch step)
- scenario: Run with `reduce: true`, `stepMs: 16`, `maxDt: 48` and history snapshots 250 ms apart. Sync every 16 ms from 1000, then seek back to 1160 after passing it. From the initial copy, the reduced-motion callback caps the entire 160 ms replay to three steps. The first pass took ten steps over ten frames, so a falling body's restored pose is wrong.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: cap applied per probe instead of per recorded frame during replay
- confidence: sure

## Mismatched pose channels silently reinterpret 2D torque as a 3D force
- where: packages/rapier/src/physics.ts:98 (physics)
- scenario: Construct `physics(kit<Pose2>(channels2), { rapier: RAPIER3D })` and drive a body with zero force and nonzero scalar torque. The call typechecks, the driver packs `[0, 0, torque]`, and the 3D world reads it as Z force with zero torque. The constructor should reject the incompatible kit/module pair.
- evidence: read
- severity: medium
- fix: packages/rapier/src/rapier.ts
- size: design
- cause: kit dimension is independent of the module's dimension
- confidence: sure

## A wrapped 3D World is accepted as a Rapier module and operated as 2D
- where: packages/rapier/src/rapier.ts:163 (dimsOf)
- scenario: Supply a 3D world through `{ World: RAPIER3D.World }` to use the custom-build interface, alongside `channels3`. This object satisfies every member of `RapierModule`, but the driver takes the 2D path and supplies gravity without Z, drops Z from positions and treats quaternion objects as scalar rotations. A wrapper should be able to declare its dimension, or the module type should require an identifying member.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts
- size: design
- cause: dimensional discriminator missing from the module contract
- confidence: sure

## Handing back a rotating body with an offset center of mass gives it the wrong linear velocity
- where: packages/rapier/src/rapier.ts:98 (two.place), packages/rapier/src/rapier.ts:126 (three.place)
- scenario: Make a dynamic body whose only collider is translated off its origin, then hold the body's origin still while an authored voice rotates it and hand it back to simulation. The center of mass moves along an arc during the hold. Both place functions pass zero linear velocity to Rapier because the body origin stayed fixed, although Rapier integrates linear velocity at the center of mass. The hand-back loses the center of mass's translational momentum.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: body-origin displacement used as center-of-mass displacement
- confidence: likely

## An in-flight store load can restore the future that a seek cut
- where: packages/rapier/src/store.ts:45 (physicsStore.load)
- scenario: Start a prepare against an async store that captures its records before returning. While it is pending, prepare and seek behind the captured frames, then branch and play until the replacement frames have paged out. When the first load resolves, the wrapper inserts its old frames before the current in-memory frames before the core pager checks cancellation. A subsequent prepare can retain those old forces instead of the replacement records at the same times.
- evidence: read
- severity: medium
- fix: packages/rapier/src/frames.ts, src/engine/history/paging.ts
- size: design
- cause: load mutates the frame log before seek invalidation is checked
- confidence: likely

## Branch changes can lose their recorded pushes on a tape implementing only the public interface
- where: packages/rapier/src/tape.ts:50 (madeSince)
- scenario: Wrap a history tape with only the required Tape methods. Play a branch with an impulse and a nonzero drive on the replay frame, seek back, and make a different branch whose first call has a different timestamp. Seek back again, select the first branch and sync across its first call before the next physics step. The timestamp differs from the old branch's next call, and without optional `idAt` or `observe` the comparator calls it a host push, so physics never unstashes the selected branch's inputs for the replayed call.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts
- size: design
- cause: branch detection depends on methods outside the required tape contract
- confidence: sure

## Seeking between frames gives the previous authored pose the seek time
- where: packages/rapier/src/physics.ts:283 (physics onSeek listener)
- scenario: Hold a body with an authored pose moving at constant speed. Sync at 1000, 1040 and 1080, seek to 1060, then resume. The holds record keyed by the selected frame contains the pose from 1040 but is adopted as if it was measured at 1060. The next hold divides the displacement from 1040 by the time since 1060, briefly giving the body too much velocity and passing that velocity to Rapier on the following step or hand-back.
- evidence: read
- severity: medium
- fix: packages/rapier/src/frames.ts
- size: function
- cause: saved pose timestamp replaced by the requested seek time
- confidence: sure

## Syncing paused physics grows its per-frame hold history without bound
- where: packages/rapier/src/physics.ts:385 (step)
- scenario: Give a physics mix history, set its rate to zero, and keep calling `sim.sync(now)` in the display loop. Mix time stays fixed but each sync increments the frame number. Physics saves a hold record for every frame, even with no held bodies. The prune cutoff is based only on mix time, so the records survive indefinitely while the core transport has already expired those numbered frames.
- evidence: read
- severity: medium
- fix: packages/rapier/src/frames.ts
- size: function
- cause: hold history ignores host-time eviction of paused frames
- confidence: sure

## The physics store drops unrelated scoped host input records
- where: packages/rapier/src/store.ts:47 (physicsStore.load)
- scenario: On a shared transport with a wrapped store, give a sibling mix a subject whose `keyOf` returns `'blits-rapier frames'`, such as a monitor for the physics log. With recorded inputs, touch that subject and let its scoped host record page out. The wrapper removes the record on load solely by stream and subject string, so the sibling loses its recorded host values on a seek past memory. Core scoped host records have a voice discriminator that physics records lack.
- evidence: read
- severity: low
- fix: packages/rapier/src/frames.ts
- size: line
- cause: physics record detection ignores the voice discriminator
- confidence: sure

## Files read
packages/rapier/src/channels.ts
packages/rapier/src/index.ts
packages/rapier/src/physics.ts
packages/rapier/src/rapier.ts
packages/rapier/src/store.ts
packages/rapier/src/tape.ts
packages/rapier/src/world.ts

<!-- done: 11 findings, files read: 7 -->
