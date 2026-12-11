## A 2D channel kit can turn a 3D body's requested torque into a force
- where: packages/rapier/src/physics.ts:99 (physics)
- scenario: Pass `kit<Pose2>(channels2)` with the initialized 3D Rapier export and drive a body with scalar torque 1 and zero force. The control frame contains `[0, 0, 1]`. The 3D step reads this as a force along z and takes its torque from the empty tail. The API should refuse the mixed dimensions before simulation.
- evidence: read
- severity: medium
- fix: packages/rapier/src/rapier.ts
- size: design
- cause: channel and module dimensions are independent
- confidence: sure

## A rejected close from a read callback still tears down the physics driver
- where: packages/rapier/src/physics.ts:445 (physics.close)
- scenario: After the world has started, a control patch calls `sim.close()` during a probe. The mix refuses the close from inside the read, but the driver has already freed the world, cleared its logs and removed its listeners. Catching the refusal leaves the mix present and the simulation permanently closed, though a refused operation should leave it usable.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: teardown precedes the read guard
- confidence: sure

## Listing opt-out still inherits a debugger's default history store
- where: packages/rapier/src/physics.ts:114 (physics)
- scenario: Install a default watched history with a store, then create standalone physics with `listed: false` and no explicit history. The store is wrapped and passed to the mix as explicit history, so the hidden mix still retains and pages its history. `MixOptions.listed` promises to skip that default.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: history fallback ignores listed
- confidence: sure

## Paused physics accumulates one hold record per host frame indefinitely
- where: packages/rapier/src/physics.ts:360 (physics.step)
- scenario: Give the mix a finite history, set its rate to zero, and keep calling `sim.sync(now)` while showing the paused scene. Ordinary host syncs advance the frame sequence even without host calls or changing controls. Each sequence gets a hold record, even for an empty world, and the mix-time threshold given to `forgetHolds` never advances. The core history expires old stationary frames by host time, so their physics records should expire or page with them.
- evidence: read
- severity: medium
- fix: packages/rapier/src/frames.ts
- size: design
- cause: hold retention uses mix time alone
- confidence: sure

## A reduced-motion seek applies maxDt once to the entire replay gap
- where: packages/rapier/src/physics.ts:183 (world patch step)
- scenario: Play a falling body with `stepMs: 16`, `maxDt: 48`, `reduce: true`, 16 ms syncs and history copies 250 ms apart. Seek back to a played frame 192 ms after the first copy and read the world. The reduced-motion callback sees the entire gap and runs at most three steps, whereas the original twelve frames each ran one. It should reconstruct the steps taken by each recorded frame, as the non-reduced fixed-step path does.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: replay is capped as one live frame
- confidence: sure

## Reading the world from a control callback after a seek can step with stale controls
- where: packages/rapier/src/physics.ts:304 (fresh)
- scenario: Play a force-driven body, seek back, and resume without querying its pose or world between the seek and first sync. A drive callback that reads `sim.world()` to compute its force triggers `read()` while `step()` is still collecting that frame's inputs. The driver's state already advances to the new frame using old logged forces before it records the callback's result, so the later world probe cannot apply the new inputs to those steps. The read should reconstruct only the sought state or return an already stepped world during control collection.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: deferred seek read can advance the live frame
- confidence: sure

## Forking before the first world cue can leave a late-joined simulation without a driver
- where: packages/rapier/src/physics.ts:320 (physics.step)
- scenario: Advance a transport with history, then create a physics mix on it and step once. Seek to a transport frame before the physics joined, add a new body there to fork away from the original calls, and resume sync and step. The tape took back the internal world cue and the fork no longer replays it. The driver still holds the original handle, so it never cues a world for the new branch and the new body never simulates.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: world cue lifetime follows a cached handle
- confidence: sure

## A body created inside a recorded host call gets a different key on replay
- where: packages/rapier/src/physics.ts:392 (physics.body)
- scenario: Use `sim.mix.call('spawn', fn)` to spawn a body and cue a force on its controls as one taped operation. Seek before the spawn and replay it. The live call runs `sim.body()` again and increments `next`, so the new body and controls use different keys. When physics uses the recorded frame inputs on that replay, its forces and goals still address the original key. The recorded operation needs to recreate the same body identity.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: body keys are allocated outside replay identity
- confidence: sure

## An outstanding store load can restore discarded future frames after a seek and fork
- where: packages/rapier/src/store.ts:45 (physicsStore.load)
- scenario: Start a slow prepare whose store captures old frame records, seek back using an already prepared position, and branch by making a new host call. Play until the corresponding new branch frames page out, then let the original load finish. The wrapper restores the captured old records to the live frame log before the core pager can apply its pending-load cutoff. A later prepare on the new branch only prepends records before the frame log's first time, so overlapping old forces can survive and drive a replay of the new branch.
- evidence: read
- severity: medium
- fix: packages/rapier/src/frames.ts
- size: design
- cause: frame restoration bypasses the pending-load cutoff
- confidence: likely

## Files read

packages/rapier/src/channels.ts
packages/rapier/src/index.ts
packages/rapier/src/physics.ts
packages/rapier/src/rapier.ts
packages/rapier/src/store.ts
packages/rapier/src/tape.ts
packages/rapier/src/world.ts

<!-- done: 9 findings, files read: 7 -->
