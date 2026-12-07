## Calls just before a fixed step wait an extra step
- where: packages/rapier/src/world.ts:134 (applyLog)
- scenario: With a 10 ms step, sync to 8 ms, then add a body or give an existing body an impulse and sync to 10 ms. The step ending at 10 ms skips the call at 8 ms because the cutoff is 5 ms. The call should take effect on the first step after it was made, at 10 ms.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts
- size: function
- cause: half-step tolerance shifts the call window
- confidence: sure

## A fixed step can use controls sampled by a frame that took no step
- where: packages/rapier/src/physics.ts:204 (world step callback)
- scenario: With a 10 ms fixed step, sync at 0, 6, and 10 ms. Change the force after the 6 ms sync and before the 10 ms sync. The 10 ms step uses the 6 ms frame's force because the lookup starts at 5 ms. It should use the force sampled in the 10 ms frame that takes the step.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: half-step lookup selects an earlier frame
- confidence: sure

## Resuming playback with a different frame cadence overwrites recorded pushes
- where: packages/rapier/src/physics.ts:387 (step)
- scenario: Record a run in which an already-playing control voice produces a different force every 10 ms, without host calls during that stretch. Seek back into the run and resume with a 30 ms frame. madeSince returns none, so the splice replaces the three recorded samples with the current sample. The catch-up steps all see that one force and leave the body in a different state from the recorded run.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: tape calls stand in for recorded physics frames
- confidence: sure

## A host branch discards frame samples that a tape branch switch needs
- where: packages/rapier/src/physics.ts:381 (step)
- scenario: Record a future with several distinct goal samples, seek back, and make an impulse to branch. The first step truncates the old future's samples. Switch back to the old tape branch and replay with a changed input that supplies those goals. The old calls can replay, but the old world's pushes and goals cannot be recovered and the new input changes its trajectory.
- evidence: read
- severity: medium
- fix: packages/rapier/src/tape.ts, packages/rapier/src/store.ts
- size: design
- cause: frame samples have no branch identity
- confidence: likely

## Paged history drops the handle needed to resume an authored hold
- where: packages/rapier/src/physics.ts:295 (holdsAt)
- scenario: With a history store, play a finite authored hold while simulated weight is zero, and run until the hold has been done longer than the memory window. Prepare and seek into that old hold, then branch there with an impulse. The original handle was purged from authored even though the store can restore its voice. The recorded holds can place the body initially, but subsequent frames no longer sample the live hold, so the body drifts despite still being held on screen.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: in-memory retention used for store-backed voice tracking
- confidence: sure

## Failed construction leaves a paging participant in a shared store
- where: packages/rapier/src/physics.ts:153 (physics)
- scenario: On a transport with a wrapped history store, try to create a second physics mix with an already used name. The driver registers its paging callback before mix creation rejects the duplicate. The shared store retains the failed driver and calls it on future loads, and repeated failed attempts add more participants with no close handle.
- evidence: read
- severity: low
- fix:
- size: line
- cause: store registration precedes mix validation
- confidence: sure

## A closed world keeps processing later seeks and taped body calls
- where: packages/rapier/src/physics.ts:507 (close)
- scenario: Close a physics driver on a shared transport, then seek back before an impulse and play past it. The still-registered seek callback runs, and the taped impulse inserts into the log that close cleared, even though this driver can no longer consume it. The closed driver stays connected to later transport seeks and retains its body and control tracking.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek subscription and recorded callbacks outlive teardown
- confidence: sure

## Reduced motion sends an infinite timestep to Rapier
- where: packages/rapier/src/physics.ts:202 (world step callback)
- scenario: Construct physics with the inherited reduce option set to true and sync a dynamic world twice. The mix disables its fixed-step path and passes Infinity as dt. The driver assigns Infinity to Rapier's timestep and looks for log entries before negative infinity, so calls such as an impulse are skipped and Rapier cannot integrate a meaningful step.
- evidence: read
- severity: high
- fix:
- size: design
- cause: reduced-motion sentinel used as elapsed simulation time
- confidence: sure

## Controls cued through the public mix are ignored
- where: packages/rapier/src/physics.ts:390 (step)
- scenario: Cue a constant force with sim.mix.cue using subjects: [ball.controls]. The force appears when probing the controls, but the body never accelerates because only body.drive adds it to driven. The driver should apply the force present on the body's controls.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: control sampling depends on the cue entry point
- confidence: sure

## The standalone driver wraps an already wrapped store and loses its frame records
- where: packages/rapier/src/physics.ts:129 (physics)
- scenario: Use the same physicsStore-wrapped store for a transport and a named standalone physics driver. The standalone driver installs a second wrapper. When preparing an old time, the inner wrapper filters out the standalone driver's paged frames before they reach its restore callback, so replay has no matching recorded pushes for the paged interval.
- evidence: read
- severity: medium
- fix: packages/rapier/src/store.ts
- size: line
- cause: wrapping a store twice hides frames from the outer wrapper
- confidence: sure

## Preparing sufficiently long stored history throws on a spread of frame records
- where: packages/rapier/src/physics.ts:150 (restore)
- scenario: With a store and a short memory window, record a long session, then prepare a time near the start. A store returning the required suffix supplies all the paged frames in that suffix. Once the frame count exceeds the JavaScript engine's function argument limit, unshift(...older) throws instead of restoring them.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unbounded array spread into a function call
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
