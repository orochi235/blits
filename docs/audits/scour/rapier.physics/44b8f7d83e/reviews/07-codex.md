## Replaying a host spawn disconnects the original body's controls
- where: packages/rapier/src/physics.ts:472 (physics.body)
- scenario: Spawn a ball inside `sim.mix.call` as in the transport replay test, and keep the original returned body in a controller. Seek back before the spawn and play through it again. The spawn reuses the physics key but replaces the Body and its controls subject. A subsequent `original.drive({ patch: gust })` cues successfully on the old controls, yet `step` probes only the replacement controls and applies no gust to the respawned ball. The controller's body should still drive that same replayed ball.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: replay preserves the key but recreates the subjects
- confidence: sure

## A closed physics mix retains every new authored pose voice
- where: packages/rapier/src/physics.ts:448 (physics.body)
- scenario: Close a physics mix and keep using its readable mix to cue finite pose animations on a body in `sim.role`, as the ended-body contract allows for `cue`. Each cue enters `Authored`'s maps, but closed physics skips every `step`, so finished voices never get removed and repeated `close` cannot clear the new entries. The pose cues should work without retaining their handles in the freed physics driver.
- evidence: read
- severity: low
- fix:
- size: line
- cause: hold tracking resumes after teardown
- confidence: sure

## Seeking with reduced motion drops fixed steps that played before the target
- where: packages/rapier/src/physics.ts:204 (physics world patch step)
- scenario: Set `reduce: true`, `stepMs: 16`, `maxDt: 48` and history with a tape and `every: 250`. Play a falling ball in 16 ms frames through 320 ms, then seek back to 160 ms. The first pass took ten steps by 160 ms. The seek restores the initial snapshot, and the reduced-motion callback applies the 48 ms cap once to the entire replay interval, taking only the last three steps. The ball at 160 ms should have the same pose and velocity as on the first pass.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: a per-frame cap is applied once across a multi-frame restore
- confidence: sure

## A gridded mix loses its world on frames between grid marks
- where: packages/rapier/src/physics.ts:178 (physics world patch)
- scenario: Use `grid: 20` with `stepMs: 10`, add a falling ball, and sync at 0 and 25 ms. The world is sampled at 20 ms, so its patch never stores the sample as `seen` for the exact mix clock of 25 ms. `read` clears `live`, making `sim.world()` undefined and subsequent body probes fall back to rest. The ball and world should show their 20 ms state until the next grid mark.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sampled timestamps are compared to the exact clock
- confidence: sure

## Grid rounding assigns a step to a frame that never took it
- where: packages/rapier/src/physics.ts:397 (physics.step)
- scenario: With `grid: 20`, `stepMs: 10`, and a drive controlled by a host variable, sync at 0 and 15 ms with zero force. Set the drive to a nonzero force before syncing at 25 ms. The engine takes both the 10 and 20 ms steps at the 25 ms sync because the 15 ms sync samples at zero. The physics log indexes the 15 ms frame as having reached step 1, so the first actual step uses its old zero force. Both steps should take the new force sampled at the 25 ms sync.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame step indices use unsampled time
- confidence: sure

## Dropping a body after close forks the shared tape
- where: packages/rapier/src/physics.ts:460 (physics.body)
- scenario: Close a physics driver on a taped transport, seek the transport back before a cue in another mix, then call the old body's `drop()` during teardown. The entry callback skips insertion, but the enclosing `m.call` still records a host operation and replaces the active future. The other mix's cue stops replaying. Dropping the body after close should leave the transport's future intact.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: teardown guard runs inside the taped operation
- confidence: sure

## Switching back across the first world cue starts a replacement world
- where: packages/rapier/src/physics.ts:358 (physics.step)
- scenario: Start a taped transport, join a physics mix, and play several frames with a falling body. Seek back before the driver's first `step`, take a different branch and step it so it cues a replacement world. Return to the fork, select the original branch and sync past its world cue. The tape restores the original voice, but the driver still tests the replacement branch's handle, sees it is done, and cues another world. The newly cued patch is read on the same world subject and initializes at that frame, losing the elapsed simulation from the original branch.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the current world handle and step origin live outside branch history
- confidence: likely

## Mix mute destroys the native bodies of a running simulation
- where: packages/rapier/src/physics.ts:358 (physics.step)
- scenario: Run a standalone simulation without history for one second with a ball added before its first sync. Call the public `sim.mix.mute({ over: 0 })` to fade its voices and continue syncing. Mute retires the internal world voice too. The next step creates a blank world whose log has already discarded the ball's add, so `sim.world()` has lost the ball and future impulses on it have no effect. Fading the mix's voices should leave the native simulation's bodies intact.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: design
- cause: the internal world voice participates in the public voice fade
- confidence: sure

## Setting the mix gain to zero makes the native world disappear
- where: packages/rapier/src/physics.ts:330 (physics.read)
- scenario: Sync a ball into the world, lower `sim.mix.gain` to 0 as when settling a demo, and sync the next frame. The mix still runs the world's stateful step, but skips its zero-weight patch evaluation, which is the only path that publishes the current state to `seen`. The stale timestamp causes `sim.world()` to return undefined, so raycasts and contact queries stop working until the gain rises. Gain should attenuate the pose contributions while the native world stays available.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: publishing the world depends on a weighted patch evaluation
- confidence: sure

## Files read

packages/rapier/src/physics.ts
packages/rapier/src/rapier.ts
packages/rapier/src/snapshot.ts
packages/rapier/src/world.ts

<!-- done: 9 findings, files read: 4 -->
