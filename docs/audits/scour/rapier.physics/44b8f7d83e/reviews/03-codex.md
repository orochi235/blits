## Reduced motion with stepMs zero can hang the first time the world advances
- where: packages/rapier/src/physics.ts:174 (physics world patch step)
- scenario: Set `stepMs: 0` to request one step per frame and enable reduced motion. After the initial sync, the world receives an infinite dt and enters the catch-up loop. Every iteration computes the same end time because the interval is zero, so sync never returns.
- evidence: read
- severity: high
- fix:
- size: function
- cause: zero interval in unbounded catch-up loop
- confidence: sure

## Reduced motion ignores the world's maximum catch-up time
- where: packages/rapier/src/physics.ts:174 (physics world patch step)
- scenario: Run with `reduce: true`, `stepMs: 16` and `maxDt: 96`, then sync after a 2000 ms gap. The reduced-motion loop steps 125 times from the last world time, whereas the ordinary fixed-step path takes six steps and drops the rest. A long hidden-tab gap can therefore stall a reduced-motion demo despite its cap, and the same gap changes the simulation by different amounts depending on the preference.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reduced-motion catch-up bypasses the engine's step cap
- confidence: sure

## Retrying a failed step applies earlier impulses again
- where: packages/rapier/src/world.ts:185 (step)
- scenario: Queue a kick on a present body, then an addition whose collider creation throws in the same interval. The kick changes the first body's velocity, and the failed addition removes its own partially created body. Correct the mutable collider description and retry the frame. The world's time still marks the start of the interval, so the kick is applied a second time even though it was queued once.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: log application mutates world state before the interval commits
- confidence: sure

## Seeking forward immediately after switching tape branches replays the wrong physics frames
- where: packages/rapier/src/physics.ts:226 (physics onSeek listener)
- scenario: Play a branch with positive control force and a taped impulse, rewind, then play a second branch with negative force and a different impulse. Rewind to the fork, use `mix.tape.switchBranch` to pick the first branch, and call `mix.seek` forward before the next `step`. The seek replays the first branch's calls, but the listener replaces the saved tape position before the only branch-switch detection in `step` can run. The lazy world read after the seek steps with the second branch's logged pushes and goals.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek discards the tape baseline before restoring the selected branch's frames
- confidence: sure

## An impulse is overwritten by the authored hold on the hand-back step
- where: packages/rapier/src/world.ts:185 (step)
- scenario: Hold a dynamic body with an authored voice at simulated weight zero. After a sync, restore simulated weight and kick the body before the next one-tick sync. The step applies the kick, then the previous frame's hold calls `setLinvel` and replaces the kicked velocity with the authored velocity, so the kick has no effect on the released body.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: impulses run before holds that replace linear velocity
- confidence: sure

## Reduced motion can step before a whole fixed interval has elapsed
- where: packages/rapier/src/physics.ts:174 (physics world patch step)
- scenario: Start two identical worlds at time 0 with `stepMs: 16`, one with reduced motion. Sync them at 15.99 ms. The reduced-motion path adds 0.016 ms of slack to the frame time and steps to 16 ms, while the normal clock still owes no step. A falling body has already moved in one world.
- evidence: read
- severity: low
- fix:
- size: line
- cause: event matching tolerance used to determine when a fixed step is due
- confidence: sure

## A frame seek before the world was cued can leave the later world visible
- where: packages/rapier/src/physics.ts:253 (read)
- scenario: Sync a shared transport, pause it, and leave it paused while a physics driver is added and first stepped. Seek by frame number to a paused frame from before the driver's world cue, at the same mix timestamp. Probing the world subject finds no world patch and never updates `seen`, but `seenAt === m.now` still passes and `world()` returns the later world's bodies.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a cached world observation is keyed only by mix time
- confidence: sure

## Wrapping a physics history store twice drops all paged physics frames on load
- where: packages/rapier/src/store.ts:24 (physicsStore)
- scenario: A caller passes a store through `physicsStore` before handing it to transport setup that also wraps its store. Paging writes the frames to the underlying store, but the inner wrapper has no registered drivers and strips every physics frame from its load result. The outer wrapper's drivers restore no frames, so a seek past memory uses missing or unrelated control data.
- evidence: read
- severity: low
- fix:
- size: line
- cause: wrapper is not idempotent and its load hides records from the outer wrapper
- confidence: sure

## Files read

packages/rapier/src/channels.ts
packages/rapier/src/index.ts
packages/rapier/src/physics.ts
packages/rapier/src/rapier.ts
packages/rapier/src/store.ts
packages/rapier/src/tape.ts
packages/rapier/src/world.ts

<!-- done: 8 findings, files read: 7 -->
