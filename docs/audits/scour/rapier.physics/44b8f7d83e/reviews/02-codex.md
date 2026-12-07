## Reduced-motion physics ignores the mix's frame cap
- where: packages/rapier/src/physics.ts:174 (world patch step)
- scenario: Set `stepMs: 16`, `maxDt: 96`, and `reduce: true`, then sync two seconds after the initial frame. Rapier runs 125 steps instead of the six it runs with the same cap at full motion.
- evidence: read. The fixed-step engine caps the step count in contribution.ts. Reduced motion disables that path, and the driver's Infinity fallback integrates the entire elapsed interval without consulting `maxDt`.
- severity: medium
- fix:
- size: function
- cause: uncapped reduced-motion catch-up
- confidence: sure

## Disabling reduced motion steps an interval that Rapier has already simulated
- where: packages/rapier/src/physics.ts:170 (world patch step)
- scenario: With `stepMs: 16` and `reduce: () => reduced`, sync initially with motion reduced, advance 160 ms, turn reduction off, and advance another 16 ms. A body falling under gravity has integrated 336 ms, although the mix has advanced 176 ms.
- evidence: read. The Infinity branch advances the Rapier state and its `t`, while contribution.ts's variable-step path updates `held.stepped` and leaves `held.ticks` untouched. The fixed-step path resumes from that old count, and the finite branch calls `stepWorld` even for timestamps the Rapier state has passed.
- severity: medium
- fix:
- size: function
- cause: separate reduced and fixed step cursors
- confidence: sure

## A callback reading a body's pose can see the pre-seek world
- where: packages/rapier/src/physics.ts:190 (simulated patch)
- scenario: On a shared transport, subscribe with `transport.onSeek(() => sim.mix.probe(body))`. After a falling body has moved, seek back to an earlier pose. The listener can read the later pose that was visible before the seek.
- evidence: read. The transport tells its listeners before the mix listener at line 224 sets `stale`. The simulated patch calls `fresh()` but never performs the seek detection in `world()` at line 403. The probe can also cache that delta for the sought timestamp, so rebuilding the world alone does not update the cached pose.
- severity: medium
- fix:
- size: function
- cause: seek detection only on the raw world accessor
- confidence: sure

## A failed collider creation can make a successful impulse apply twice
- where: packages/rapier/src/world.ts:145 (applyLog)
- scenario: Queue an impulse for an existing body, then add another body with a collider whose creation throws once. Retry the step once creation will succeed. The old body receives the impulse again, although it was queued once.
- evidence: read. The impulse mutates the first body immediately. The catch rolls back only the partially created second body, and the failed step never reaches the assignment to `state.t`, so the retry takes the same log slice.
- severity: medium
- fix:
- size: function
- cause: partial application without a committed log cursor
- confidence: sure

## Wrapping an already wrapped store drops the frame records needed by the outer wrapper
- where: packages/rapier/src/store.ts:21 (physicsStore)
- scenario: A transport's store setup calls `physicsStore` on a store already passed through `physicsStore`, then plays a body under varying forces until they page out. Preparing and seeking into those frames can reconstruct a different trajectory.
- evidence: read. Physics registers its FrameLog on the outer wrapper. Paging reaches the underlying store, but the outer wrapper calls the inner wrapper's `load`, which filters out every Rapier frame record before the outer wrapper can restore any. The setup in physics.ts already avoids equivalent double wrapping internally.
- severity: medium
- fix:
- size: line
- cause: wrapper filters its own input format when nested
- confidence: sure

## A zero step interval hangs under reduced motion
- where: packages/rapier/src/physics.ts:174 (world patch step)
- scenario: Pass `stepMs: 0` and `reduce: true`, sync once, then sync again at a later time. The second sync loops indefinitely.
- evidence: read. The engine treats zero as disabling fixed steps and supplies an infinite duration in reduced motion. The driver retains the zero interval, so `base + n * stepMs` stays at `base` while the loop repeatedly tries zero-length steps.
- severity: medium
- fix:
- size: line
- cause: catch-up loop requires a positive interval
- confidence: sure

## A capped world can lose valid steps when read after a seek
- where: packages/rapier/src/physics.ts:163 (world patch step)
- scenario: With `stepMs: 16`, `maxDt: 96`, and snapshots every 250 ms, start a falling body at mix time 0 and sync at regular 16 ms intervals past 200 ms. Seek back to 192 ms and read its pose. The restore can run six steps from the initial snapshot where uninterrupted playback ran twelve.
- evidence: read. The latest snapshot for the target is at 0. The engine's fixed-step replay applies its per-read cap to the entire gap from that snapshot, and its ahead-state reuse is disabled with `maxDt`. The driver has the intervening frame log but only reads it once per step the engine invokes.
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: per-frame step cap reapplied to a multi-frame restore
- confidence: sure

## Switching branches and seeking forward can replay the other branch's forces
- where: packages/rapier/src/physics.ts:224 (mix seek listener)
- scenario: Run a positive-force branch, seek back and create a negative-force branch with a distinct tape call, then seek back again and switch the tape to the positive-force branch. Call `mix.seek(endTime)` directly and inspect the body via `world()`. The world can replay negative-force frames on the selected positive-force branch.
- evidence: read. The only branch frame exchange is in `step()` at lines 290–294. Forward seek plays the selected tape and the listener immediately replaces `taped` with its resulting state, leaving the old branch's frames in `frames.list`; `world()` rebuilds from that list before any `step()` can detect a change.
- severity: medium
- fix:
- size: function
- cause: branch frame selection only during sync
- confidence: likely

## A pose voice cued through the mix cannot hand the body back from its shown position
- where: packages/rapier/src/physics.ts:368 (body cue)
- scenario: Cue a pose voice with `sim.mix.cue({ subjects: [body], role: sim.role, patch })`, turn the simulated voice's weight to zero, and show the body at an authored position. Restore simulation weight. The world never followed the authored position, so the pose jumps back to the independently simulated body.
- evidence: read. The core mix accepts and blends the role normally. The driver's only call to `authored.track` is in `Body.cue`, and `Authored.hold` iterates only its tracked voices.
- severity: medium
- fix: packages/rapier/src/holds.ts
- size: design
- cause: authored hold registration bypassed by the mix API
- confidence: sure

## Reusing a body description can change the pose of an earlier body on replay
- where: packages/rapier/src/physics.ts:261 (adding)
- scenario: Use a Rapier rigid-body description at x=0 to add a body, sync until it exists, then reuse the description with `setTranslation` at x=5 for a second body. Seek to before the first addition and play it again. The first body is rebuilt at x=5.
- evidence: read. The taped callback closes over the original mutable description and supplies that same object to every replayed add. `applyLog` gives it to `createRigidBody` at application time. Collider descriptions are retained the same way.
- severity: medium
- fix:
- size: design
- cause: replay retains mutable builder objects by reference
- confidence: sure

## The rounding window shifts inputs that arrive just before a physics tick
- where: packages/rapier/src/physics.ts:106 (physics)
- scenario: With a 16 ms step and an origin of 1000 ms, sync at 1015.99 ms, queue an impulse, and sync at 1016 ms. The world waits until 1032 ms to apply the impulse. A force sampled at 1016 ms can likewise lose that tick to the sample from 1015.99 ms.
- evidence: read. The 0.016 ms tolerance exceeds the real 0.01 ms gap. The log replay at world.ts:146 excludes entries at or after 1015.984 ms, and the frame lookup at physics.ts:169 picks the first frame at or after that same early cutoff.
- severity: low
- fix: packages/rapier/src/world.ts
- size: function
- cause: fixed tolerance conflates distinct timestamps
- confidence: sure

## A paged seek can recover a tape branch after its physics frames have been discarded
- where: packages/rapier/src/physics.ts:328 (step)
- scenario: With a history store, play a branch with varying pushes, seek back and fork it, then run the new branch until its fork is older than the memory window. Prepare and seek back to that fork and switch to the first tape branch. The old tape calls are still available, but the recorded physics inputs for the branch cannot be recovered.
- evidence: read. `frames.stash` removes the first branch's future from the active frame list. `takeBefore` only pages that active list, and `forget` deletes the stashed frames based on the fork time even when there is a store. The store-backed tape is retained independently of that window.
- severity: medium
- fix: packages/rapier/src/frames.ts, packages/rapier/src/store.ts
- size: design
- cause: alternate branch frames are pruned without paging
- confidence: sure

## Seeking to a particular paused frame can restore a later frame's authored hold
- where: packages/rapier/src/physics.ts:236 (mix seek listener)
- scenario: Pause at a held body's pose A and save the frame number. While still paused, change the authored pose to B and sync, then resume and sync. Seek to the saved frame by number and branch there by handing control back to the simulation. The first resumed step can place the body at B rather than A.
- evidence: read. Same-time samples preserve one frame record at line 322, even though line 348 recomputes the authored hold with each new pose. The next advancing frame stores the last paused hold. The seek listener scans by mix timestamp alone and adopts that record, without using the selected frame sequence to recover the earlier hold.
- severity: medium
- fix: packages/rapier/src/frames.ts
- size: design
- cause: paused holds lack frame-sequence identity
- confidence: likely

## Reading a fresh world record after close can allocate a Rapier world that is never freed
- where: packages/rapier/src/physics.ts:161 (world patch state initializer)
- scenario: Keep a debugger's world subject for a physics mix on a history-enabled transport. Close the physics, seek the transport back before the world voice was cued, and project through that cue and probe the subject. The closed driver can allocate a fresh native world again.
- evidence: read. The mix stays attached on close, and the taped cue can create a new projected voice. The engine's fresh record constructor runs the patch's unguarded `state` initializer before either closed check in `step` or `at`. `worlds.create` retains the new state in its holding set, while later calls to `close` exit before freeing it.
- severity: medium
- fix: packages/rapier/src/world.ts
- size: function
- cause: world allocation bypasses the closed guard
- confidence: likely

## Files read

packages/rapier/src/channels.ts
packages/rapier/src/index.ts
packages/rapier/src/physics.ts
packages/rapier/src/rapier.ts
packages/rapier/src/store.ts
packages/rapier/src/tape.ts
packages/rapier/src/world.ts

<!-- done: 14 findings, files read: 7 -->
