# Changelog

This package follows [semver](https://semver.org). Below 1.0.0, a breaking change bumps the minor
version and everything else the patch. The release workflow refuses a `rapier-v*` tag with no
section here.

## Unreleased

### Fixed

- Switching physics tape branches preserves recorded inputs before the original divergence, including
  when returning from storage. Replaying calls identifies the right fork when a tape omits some IDs.

- Seeking across an authored hold no longer expires its cue while the hold is still seekable.

- Physics keeps numbered holds and prepared inputs as long as the engine can seek to them, including across pauses and host-clock rebases.

- Seeking into a capped physics frame preserves the original step budget on later replays.

- Seeking forward restores the last frame’s outgoing hold and preserves the original pose sample time when landing inside a frame.

- Pending physics history loads retain only the latest rewrite of each paged record.

- If removing a temporary force or torque fails, Rapier keeps the completed step and removes the remaining pushes before applying new ones.

- Retrying a failed physics step after a hold changes applies the new pose and velocity.

- If an authored pose probe throws, all held bodies calculate their next velocity from the last completed pose sample.

- In-memory world snapshots retain direct assignments to a Rapier body’s `userData`.

- Replaying a call at an exact logged frame uses that frame’s controls and holds when several frames are within the replay tolerance.

## 0.9.4

### Changed

- Built and tested against engine 3.3.0.

## 0.9.3

- Forward the frame for numbered history preparations and load physics pushes from the selected world snapshot.

### Fixed

- Handing a body back to physics shows its last authored pose before the next simulation step.

- The 3D kinematic facing channel declares its four-number width so it can be read with `pull`.

- The `gravity` array is copied when `physics` is called. Writing to it before the first step changed the world's gravity.
- Calling `step` before the mix's first sync does nothing. Several such calls logged frames with no time, and the first
  real step could take the empty controls of one of them in place of a drive's force.
- A `body` call that throws, as when the mix's `reduce` does, no longer leaves a body in the world that nothing can
  drop.
- The docs for `world()` say when a seek keeps a change made to the world directly. They said every seek loses it,
  where one that replays from a copy made after the change keeps it.
- A history store whose `page` throws once no longer loses the pushes, goals, and holds it was given. They stay in
  memory and are paged on the next frame.
- Under a `grid`, a mix's or its transport's, a frame between two grid marks shows the world, where `world()` was
  `undefined` and every body went to its rest. A frame's drives push the steps that frame takes, and an impulse lands on
  the step after the time the grid rounds to, as a cue does.
- `world()` answers while the mix's `gain` is 0, as when a demo settles on losing focus. It was `undefined` until the
  gain rose, so raycasts and contact queries stopped.
- A seek by frame number to a paused frame before the world was made shows no world, where it showed the one made later
  in the same pause.
- Once a physics on a shared transport is closed, the transport's tape can make its calls again: a `body`, `impulse`, or
  `drive` inside a replayed `mix.call` no longer reports that the physics is closed. The replayed `body` gives the body it
  gave the first time, closed or not.
- Dropping a body once its physics is closed no longer records a call on the shared transport's tape, which cut off the
  calls ahead of a seek back.
- A closed physics no longer keeps the handle of each voice a body's `cue` plays in the simulation's role.
- `tape.switchBranch` back to a branch whose world another branch had replaced plays that world on. The next `step` made
  a new one there, which lost the simulation so far and cut off the calls ahead on the branch just picked.
- `mix.mute` no longer restarts the simulation. It fades what the bodies show, and the world plays on as it was, where
  it began again with every body at its starting pose, or without them once history had let their calls go.
- A seek forward past the last frame played pushes the steps from there by what the controls read where it lands, as a
  long frame does. It went on with the last frame's force, so a drive that had ended by then kept pushing.
- A seek under reduced motion with `maxDt` replays each frame's steps as it was played. It capped the whole stretch it
  replayed as one frame, so most of the steps before the time sought were dropped.
- A step whose force or torque call throws, as a wrapped Rapier body's can, takes back the pushes it had added. They
  stayed in the world, and the next step added them again.
- A body's `userData` is the object its description was given. It was a copy, so a `Map`, a `Date`, or an instance of
  a class with private fields threw when used, and none was the host's own.
- A seek keeps each body's `userData`. Rapier's snapshot leaves it out, so a world rebuilt from one had none.
- A 3D body handed back to the simulation after an authored half turn in one frame spins on the way it was turning. At
  an exact half turn it could spin the other way.

## 0.9.2

### Changed

- Built and tested against engine 3.1.1.

## 0.9.1

### Fixed

- With a history store, playing on from a seek back into a stretch an earlier seek forward had passed no longer
  leaves that stretch's pushes in the store, which a later replay read in place of the new ones.
- With a history store, a body no longer keeps the handle of every finished voice its `cue` played in the simulation's
  role, nor one more each time a replayed `mix.call` cued it again.
- A host may sync between `prepare` and the `seek` it is for. The next sync let go of the pushes and goals `prepare` had
  loaded, and the seek replayed the world with later ones.
- Authored holds `prepare` loaded are kept for the seek as long as the mix keeps what it loaded, and then let go of.
  Those of a paused stretch stayed in memory for as long as the mix stayed paused, and the rest went at the next sync.
- Seeking back and playing on again and again no longer keeps the authored holds of every run it replaced.
- A seek into the middle of a frame that took several steps, played on from there, no longer changes the pushes and
  goals a later replay gives the steps before it. They were read from the frame played after the seek.
- A branch paged again while `prepare` loads comes back with the inputs it was last played with, not those of the
  copy the load had already read.
- The README's table of kinematic channels names `mean` for `goal` and `facing`, as the channels have been since 0.8.0.

## 0.9.0

### Breaking

- **Types only:** a body's `cue` takes a patch written for bodies, and refuses one written for
  another kind of subject.
- **`body` and a body's `impulse` throw once the physics is closed.** `body` cued a voice on the mix for a body that no
  world held, and an impulse was lost. A body's `drive` throws too, whose push no world would read. `step`, `sync`, `drop`, and `close` still do nothing to the world.

## 0.8.0

### Breaking

- Needs `@msb235/blits` 2.x: it reads `mean` and `probe`'s `role`, which 1.x lacks.

### Changed

- `goal` and `facing` are the engine's new `mean` channels, where they were `last`: voices writing
  one count by their weight, so a crossfade between two goals moves a kinematic body from one to the
  other, where the last cued voice's goal won outright. Needs the engine release that adds `mean`.

- A body held by an authored voice in the simulation's role is put where that role shows it, and
  handed back from there. A voice outside the role no longer counts twice: a body held at `[4, 0]`
  under a voice adding `[0, 1]` is handed back at `[4, 0]` and shown at `[4, 1]`, where it was
  handed back at `[4, 1]` and shown at `[4, 2]`. It needs an engine whose `probe` takes `role`;
  on an older one the hand-back counts the outside voice as before.

### Fixed

- Replay keeps body keys and restores the fixed-step world on a new branch after seeking before
  its first cue. Control sampling reads the restored world before advancing the new frame.
- History keeps the actual sample time of authored poses, pages out expired paused frames, and
  filters in-flight loads at a seek cut without consuming scoped inputs from other mixes.
- Wrapped Rapier modules can declare their dimensions. The constructor checks the kit’s pose and
  control widths. Hand-back preserves the center of mass velocity, and a drive leaves persistent
  Rapier forces and torques in place.
- A refused close leaves the world usable. Unlisted physics mixes skip debugger-supplied history.

- Replaying a selected tape branch restores its physics frames when the tape provides only its
  required public methods.

## 0.7.16

- Authored hand-back takes its pose and contribution weights from the same isolated role read.

### Changed

- Built and tested against engine 1.11.0.

## 0.7.15

### Fixed

- Bound cues use `BoundSpec` and reject target predicates because the subject is already fixed.

## 0.7.14

### Fixed

- Physics replays each fixed step using the inputs of the frame that reached it, including after seeking into a long frame. Alternate tape branches keep separate controls even when their first calls have the same timestamp.

- An authored hold keeps its speed through paused pose changes and updates it on even very small advances in mix time.

- A paged history keeps the recorded physics controls of alternate tape branches.

- A forward seek along a selected tape branch restores that branch's physics controls.

- A seek to a specific paused frame restores the authored holds from that frame.

- Reusing a body or collider description for another body preserves the original description on replay.

- Impulses survive authored hand-back and are applied only once if creating a collider
  interrupts a step that is later retried.

- Reduced motion honors the physics catch-up limit, waits for each full fixed step, and can be
  turned off without integrating the same steps again. Invalid physics step intervals throw at
  construction. Calls and controls just before a step boundary apply to the expected step.
- Debugger probes after closing physics no longer allocate another native world.

- A transport seek listener reads the body pose at the seek destination, and seeking to a frame
  before the world was added hides it even when both frames share a time.

- Calling `physicsStore` again on the same wrapper preserves its worlds' frame records.

- A seek past memory through a store holding hours of frames no longer throws a `RangeError`
  while it takes the frames back.
- A physics mix its transport refuses, as it does a second mix under a name already taken, no
  longer stays subscribed to the transport's store, where every load paged frames into it.
- A physics mix made alone with a store already wrapped by `physicsStore` replays a seek past
  memory exactly, where it wrapped the store again and lost the frames it paged.
- A physics mix closed while its store loads frames for a seek takes none of them in.
- A closed physics mix on a shared transport stops listening for its seeks, and the calls the
  transport's tape makes again no longer refill its log. Closing also lets go of its bodies' records.
- `world()` after a seek to before the physics mix's first step returns undefined, where it
  returned the world from before the seek, future bodies included.
- A transport's `onSeek` listener reading `world()` sees the world at the time sought, where it
  saw the world from before the seek.
- A body whose collider Rapier refuses to make is taken back out of the world, where it stayed
  half made with no key to drop it by.
- Reading the world at projected times, as a debugger does while the mix is paused, keeps at
  most one Rapier world beside the live one, where each projection's world stayed allocated
  until the next step.
- A 3D kinematic `facing` keyed with a quaternion of more or less than unit length turns through
  the right rotations between keys, where its length skewed the weighting.
- A voice put in `sim.role` by a tag the mix's `roles` names, or by the deprecated `locus`, holds
  the body in the world as one cued with `role` does, where only the display moved.
- A voice cued on a body's `controls` through `sim.mix.cue` pushes the body, as one cued with
  `drive` does, where the world never read it.
- A step takes the calls made and the controls read up to its own end. An `impulse`, `drop` or
  `body` made in the second half of a step's stretch waited a step longer, a step read the
  controls of an earlier frame that took no step, and an impulse made before the world's first
  step could apply twice.
- Under reduced motion the world takes the same steps it does at full motion, where it took one
  step of infinite length a frame and skipped every `impulse`, `drop` and `body` call.
- A frame that takes no step, paused at rate 0 or synced at the time just sought, no longer
  replaces the record of the frame before it at that time: a later seek back replays the step
  ending there with the push it took, and an authored hold keeps its speed through the pause.
- A seek to the frame the mix stands on keeps the authored holds due on the next step, where
  the body went to free simulation for a step and lost the speed of its hold.
- With a history store, a seek past memory back into an authored voice that had finished holds
  the body again, where the world had let go of the voice and simulated the body freely.
- A branch `tape.switchBranch` picks again replays with the pushes, holds and goals its own frames
  read, where a host call that started another branch threw them away and the frames the tape
  makes calls in read the other branch's.
- Replaying a long tape no longer costs each frame time and memory in proportion to the calls
  still ahead.

## 0.7.13

### Changed

- Built and tested against engine 1.8.2.

## 0.7.12

### Changed

- Built and tested against engine 1.8.1.

## 0.7.11

### Changed

- Built and tested against engine 1.8.0.

## 0.7.10

### Changed

- Built and tested against engine 1.7.0.

## 0.7.9

### Changed

- Built and tested against engine 1.6.0.

## 0.7.8

### Changed

- Built and tested against engine 1.5.3.

## 0.7.7

### Changed

- Built and tested against engine 1.5.2.

## 0.7.6

### Changed

- Built and tested against engine 1.5.1.

## 0.7.5

### Added

- `Physics.close()` closes the mix, frees every Rapier world it holds, and takes the physics off
  its transport's `physicsStore`. Call it in place of `mix.close()`.
- A debugger lists the mix's subjects as `world`, `body 0` and `controls 0`, where it listed them
  as `Object #1` and on. A `labelOf` passed to `physics` still names them instead.

### Changed

- `@msb235/blits` is a peer at `^1.3.0`, where it was `^1.1.0`: the first engine with `bind`.

### Fixed

- A seek back into an authored hold whose voices had already finished holds the body again on
  the replay, where the world used to simulate it freely.
- After a seek back, a call the host made between frames, such as a `drive`, a `cue` or a write to
  the simulated voice's weight, reaches the world on the frame after it, as it first did, where the
  replay used to apply it a frame early.
- A seek into an authored hold keeps the hold and its speed from the frame sought, where the
  first frame after it placed nothing and the next set the body at rest, so a body let go soon
  after was released standing still.
- The README says that a held body is handed back where it was shown, voices outside the
  simulation's role included, so those voices count twice from then on; it used to say only that
  they add on top.
- A world a seek replaces is packed back into a snapshot and freed, where it used to stay
  allocated in Rapier's memory for the session.
- A 3D body handed back from an authored hold spins about the axis the hold turned it on. Its
  spin was worked out in the body's own axes and given to Rapier as the world's, so a body turned
  away from where it started spun about the wrong axis once let go.

## 0.7.4

### Changed

- Built and tested against engine 1.4.0.

## 0.7.3

### Changed

- `Body.cue` and `Body.drive` cue through the engine's `bind`, so a spec naming `subjects` throws
  the engine's message, prefixed `blits:`.
- Needs `@msb235/blits` 1.3.0 or later, for `bind`: the peer range rises with the next engine release.
- `channels2`, `channels3`, `kinematic2`, and `kinematic3` are typed as the engine's `Kit`, so their
  properties are `readonly`. They behave as before.

## 0.7.2

### Fixed

- A seek past memory through a store that returns everything replays from the world's latest copy
  before the time sought, not its first, so the log of frames it brings back stays bounded.

## 0.7.1

### Changed

- Built and tested against engine 1.1.1.

## 0.7.0

### Breaking

- `@msb235/blits` is a peer at `^1.1.0`, where it was `^1.0.0`. It needs that release's `mix.onSeek`
  and `mix.call`.

### Fixed

- `impulse`, `drop` and `body` are calls on the mix's tape, so a `cue` or any other host call made
  after a seek back leaves the calls ahead behind, and `tape.switchBranch` brings them back. The
  world learns of each seek from `onSeek`, paused or not, where it guessed from frame numbers and
  timestamps. A host making a call again once the mix has played past it again has made it twice,
  as with a `cue`.
- A seek forward after a seek back past memory, with a history store, replays exactly: the world
  paged its log of pushes before stepping through it, so the stretch replayed with the wrong push.

## 0.6.0

### Breaking

- `@msb235/blits` is a peer at `^1.0.0`, where it was `^0.20.0`. Built and tested against engine
  1.0.0; nothing here uses what that release changed.

## 0.5.0

### Breaking

- `@msb235/blits` is a peer at `^0.20.0`, where it was `^0.19.0`. Built and tested against engine
  0.20.0; a physics mix on a transport reads its `Transport.history`.

### Added

- A physics mix plays on a shared `transport`: the host syncs the transport and calls the new
  `sim.step()`, and the world seeks with the transport's other mixes. `physicsStore(store)` wraps
  the transport's history store so the world's log of pushes pages through it. `sim.sync` on a
  transport throws, as does `physics` on a transport whose store is not wrapped.
- The mix is named `'physics'` when `physics` is given no `name`, so the debug panel lists it.

### Fixed

- A seek forward after playing on from a seek back replays the world with the pushes logged the
  first time. Playing on dropped every frame logged ahead, so the world replayed that stretch with
  one frame's push.
- An `impulse`, `drop` or `body` call made after a seek lets go of the calls logged ahead of it
  before the seek. A host making its calls again on the way did each twice, and a call it did not
  make again still happened.
- A body shows the time sought as soon as a seek lands, and `sim.world()` returns that world. It
  showed the world from before the seek until the next frame, and on that frame too if no time
  had passed.
- A mix given no `history` keeps the one a debugger's `watched().history` gives it. The world
  logged only one frame of pushes, so the debugger's seek replayed every step with that frame's.
- Without a history `store`, the log of `impulse`, `drop` and `body` calls lets go of what history
  can no longer reach. It grew for the session, holding every body's Rapier description.

## 0.4.0

### Breaking

- `@msb235/blits` is a peer at `^0.19.0`, where it was `^0.18.0`. Built and tested against engine
  0.19.0; nothing here uses what that release changed.
- `PhysicsOptions` no longer takes `keyOf`: every subject in the mix is the driver's, and it keys
  them itself.

### Added

- Kinematic bodies moved by a voice: `kinematic2` and `kinematic3` add `goal` and `facing` channels
  to a body's controls, which move a kinematic body over the next step. Neither has a rest, so a
  body no voice writes stays where it is.
- History pages to a `store`. The world's state packs to plain data, its Rapier snapshot as base64,
  and the log of each frame's pushes pages out beside it, so memory stays bounded.

### Fixed

- Pushes, impulses, drops and added bodies are logged at the mix's time (`mix.now`), not the host's
  timestamp, so a seek, `rebase` or rate other than 1 no longer files them at the wrong step.
- The log of each frame's pushes reaches back to the world copy a replay at the edge of memory
  starts from, not just `history.ms`.
- `channels2`'s `rotation` takes a turn as `2 * Math.PI`. It was `angle()`, whose turn is 360, so
  two radian angles either side of ±π blended the long way round, through 0.

## 0.3.0

### Breaking

- `@msb235/blits` is a peer at `^0.18.0`, where it was `^0.17.0`. Built and tested against engine
  0.18.0; nothing here uses what that release changed.

## 0.2.0

### Breaking

- `@msb235/blits` is a peer at `^0.17.0`, where it was `^0.16.1`. Built and tested against engine
  0.17.0; nothing here uses what that release changed.

### Added

- `physics` takes `weight`, a number or a signal, for every body's simulated voice. A signal hands
  bodies between physics and authored poses with nothing written from the frame loop. Fading
  `simulated` out ended it for good, so a body could not be handed back.

### Fixed

- A body handed back to physics starts where it was shown, at the speed it was shown moving. The
  world went on simulating it while an authored voice held it, so it jumped back to wherever the
  simulation had taken it, such as against a wall that a push had sent it to.

## 0.1.0

### Added

- `physics`, which holds a Rapier world in a blits mix: bodies as subjects, `force` and `torque`
  voices on each body's controls, a simulated voice in a role that crossfades with authored
  motion, impulses and drops logged at mix time, and exact replay on a seek. 2D and 3D share the
  API through `channels2` and `channels3`.
