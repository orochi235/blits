## A control push erases forces and torques added through Rapier
- where: packages/rapier/src/world.ts:230 (step)
- scenario: Apply a persistent Rapier force to a body through the live world and cue a one-frame blits drive on it → both forces contribute to that frame, then the driver resets the body's entire force and torque accumulators. The persistent force vanishes even without a seek, and a force-only drive also erases any independent persistent torque.
- evidence: read
- severity: medium
- fix: packages/rapier/src/rapier.ts
- size: function
- cause: cleanup clears the whole accumulator instead of removing the drive's contribution
- confidence: sure

## Reduced-motion seeks apply the catch-up cap once across several recorded frames
- where: packages/rapier/src/physics.ts:183 (world patch step)
- scenario: Set `reduce: true`, `stepMs: 16`, `maxDt: 48`, and save history copies 250 ms apart. Play a falling body at 16 ms per frame, then seek to a frame 160 ms after the preceding world copy → replay under reduced motion receives one infinite-dt callback and runs only the last three steps. The first pass took ten steps across ten frames, so the restored height and velocity differ.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reduced-motion catch-up caps the entire restored interval instead of each recorded frame
- confidence: sure

## A paused physics mix retains a hold record for every sync indefinitely
- where: packages/rapier/src/physics.ts:385 (step)
- scenario: Enable finite history, set `sim.mix.rate = 0`, and keep calling `sim.sync(now)` as the README's frame loop does → every new sequence adds a hold record, even in a scene with no authored holds. Eviction compares only mix time, which is frozen, so the records grow for the entire pause and are never paged or discarded according to the history window.
- evidence: read
- severity: medium
- fix: packages/rapier/src/frames.ts
- size: design
- cause: per-frame records use only mix time for retention
- confidence: sure

## A store load that overlaps a seek can restore records from the discarded future
- where: packages/rapier/src/store.ts:45 (physicsStore.load)
- scenario: Start a `prepare` against a store that snapshots its result before an asynchronous read completes, then seek back inside the retained window before that read resolves → the engine cuts the store and filters or cancels the in-flight preparation by frame sequence. The wrapper has already installed the stale push and hold records directly in the physics log before those checks, so physics can retain and replay input records the seek cut.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/history/unpage.ts
- size: design
- cause: physics restores records before the engine validates the pending load
- confidence: sure

## A body created inside a recorded host call gets a different key on replay
- where: packages/rapier/src/physics.ts:392 (body)
- scenario: Create a projectile inside `sim.mix.call('spawn', () => { ball = sim.body(desc, collider); })`, then on a later frame call `ball.impulse([1, 0])`. Seek back before the spawn and play through both calls → the outer callback runs again and increments `next`, so the replayed body has a new key. The separately recorded impulse still targets the original key and silently misses the replayed body. A later recorded drop misses for the same reason.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/onseek.ts
- size: design
- cause: body identity is allocated outside replay-stable state
- confidence: sure

## Geometry and controls can disagree on the world's dimension
- where: packages/rapier/src/physics.ts:104 (physics)
- scenario: In an app with both Rapier builds, pass `channels3` and accidentally supply the initialized 2D module → the call typechecks, but the simulated voice writes a two-element position and scalar angle into a three-element position channel and quaternion channel. In the reverse mismatch a 2D force and torque record becomes a 3D force, turning the intended torque into a z component.
- evidence: read
- severity: low
- fix: packages/rapier/src/channels.ts, packages/rapier/src/rapier.ts
- size: design
- cause: the kit and Rapier module choose dimensions independently
- confidence: sure

## A rotating authored body with an offset center of mass is handed back at the wrong speed
- where: packages/rapier/src/rapier.ts:98 (two.place), packages/rapier/src/rapier.ts:126 (three.place)
- scenario: Give a dynamic body a collider translated to one side of its origin, hold its origin fixed, and rotate it with an authored voice. Fade back to physics while it is rotating → the driver sets linear velocity to zero from the stationary origin, although Rapier's linear velocity is that of the center of mass, which was moving around the origin. The body's origin immediately starts moving around the now-stationary center of mass, producing a discontinuity at hand-back.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: origin velocity is passed to a center-of-mass velocity setter
- confidence: likely

## A host call after a redo in the same frame fails to preserve the abandoned branch
- where: packages/rapier/src/physics.ts:262 (tape observer)
- scenario: On a shared transport, play a branch with two recorded impulses, seek before both, and sync just far enough to replay the first impulse. Make a new host call before the documented `sim.step()` and while the second impulse is still ahead → the tape forks, but `advanced` stays `'tape'` from the first redo. Reconciliation classifies the calls as replay and skips stashing the discarded future. Continuing with different pushes overwrites that future's frames, so selecting the old tape branch later cannot recover its recorded inputs.
- evidence: read
- severity: medium
- fix: packages/rapier/src/tape.ts
- size: design
- cause: a single first-event flag loses a host push and its fork after a redo
- confidence: sure

## A feedback control can step the world before its new input is logged after a seek
- where: packages/rapier/src/physics.ts:304 (fresh)
- scenario: Drive a body with a control patch that reads its pose via `sim.mix.probe(body)`. Seek back and resume with `sim.sync` without reading the body first → `stale` is still true when the control patch runs. Its pose read calls `fresh()`, which probes the world at the resumed frame and takes its steps using the old frame log. The new push is recorded only afterward and the second probe cannot repeat the steps, so the resumed frame uses the wrong input.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: lazy seek refresh can advance the world during control sampling
- confidence: sure

## A close refused inside a read has already torn down the physics
- where: packages/rapier/src/physics.ts:447 (close)
- scenario: A control patch attempts `sim.close()` when it reaches a threshold → the mix correctly throws because the callback is inside a read, but the driver has already freed the worlds, cleared its logs and disconnected the store. The mix survives with an unusable physics driver, and a subsequent allowed `sim.close()` returns early instead of unregistering it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: irreversible teardown precedes the mix's read guard
- confidence: sure

## An unlisted physics mix can inherit and write the debugger's default history store
- where: packages/rapier/src/physics.ts:114 (physics)
- scenario: Set a debugger's default history with a store, then create a standalone physics mix with `listed: false` and no explicit history → the driver wraps the debugger's store and passes it as explicit mix history. The hidden mix records and pages world history despite the documented opt-out. Without a store, the driver still sizes and retains its own frame and hold history against the debugger's window even though the mix has no history.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: debugger fallback bypasses the mix's listed option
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
