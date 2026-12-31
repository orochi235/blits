# Changelog

This package follows [semver](https://semver.org). Below 1.0.0, a breaking change bumps the minor
version and everything else the patch. The release workflow refuses a `quarks-v*` tag with no
section here.

## Unreleased

### Breaking

- It needs the engine it is released with, for `mix.playedSince`; an older one has no such call.

### Fixed

- `carry: 'float'` emits on the frames a host's own loop does under a mix's `maxDt`. It took each step as a difference of two
  running totals, which could round to a hair under the capped step and emit a particle a frame late or early. Several syncs
  between two writes are now added one by one, as that loop's frames would be.

## 0.20.0

### Breaking

- **`write` throws while another driver is emitting particles,** as when a behavior's `initialize` calls it. The rest
  of the outer burst was born at the wrong speed, size, life, or color, and with the inner burst's scale and rotation.
  Write each driver after the other returns.

### Fixed

- Attaching or detaching a subject on a second driver from a behavior's `initialize` no longer takes the first driver's
  scaled start values as authored, or puts the authored ones back before the first driver's burst is done.
- A burst a patch sent on a frame whose probe failed is dropped with that frame, whichever driver drained it. It came a
  write late where the subject's own driver did.
- A seek back drops a patch's burst still waiting for a second driver's `write`, where it was sent after the time sought.
  It came at the earlier frame, and again as the tape sent it.
- An emitter's or source's `drop` called inside a patch is refused whole. It detached the emitter and left its voices
  playing, and a later `drop` did nothing.
- `drop` on an emitter or source dropped before ends the voices a seek back revived. They played on, with nothing
  to end them.

## 0.19.2

### Changed

- Built and tested against engine 3.1.1.

## 0.19.1

### Changed

- Built and tested against engine 3.1.0.

## 0.19.0

### Breaking

- **Types only:** an emitter's `cue` takes a patch written for emitters, on a mix of `unknown` too, and refuses one written for
  another kind of subject.
- **`emitter.burst` throws once the emitter is dropped,** as its `cue` does. The particles never came, and nothing said
  so. Stop calling it after `drop`.

### Changed

- The `@msb235/blits` peer range takes 3.x as well as 1.3 and 2.x.

## 0.18.0

### Breaking

- **Types only:** `wire` and `particles` fail to typecheck on a driver whose mix's subject
  type can't hold an `Emitter`. Such a mix took one before and threw once a patch read a field
  the emitter doesn't have. A mix of `unknown`, or of a union with `Emitter`, is unchanged.

### Fixed

- Exact emission preserves fractional clock intervals across writes. A failed capture leaves
  other systems emitting, and a burst for a newly attached subject reaches its next write.
- A driver refuses a nested write before changing any emission state. Reattaching during a birth
  preserves the authored parameters, and a trail length generator cannot share a scaled start value.

## 0.17.16

### Changed

- Built and tested against engine 1.11.0.

## 0.17.15

### Fixed

- Bound cues use `BoundSpec` and reject target predicates because the subject is already fixed.

## 0.17.14

### Changed

- Built and tested against engine 1.9.0.

## 0.17.13

### Changed

- Built and tested against engine 1.8.2.

## 0.17.12

### Changed

- Built and tested against engine 1.8.1.

## 0.17.11

### Changed

- Built and tested against engine 1.8.0.

## 0.17.10

### Changed

- Built and tested against engine 1.7.0.

## 0.17.9

### Changed

- Built and tested against engine 1.6.0.

## 0.17.8

### Changed

- Built and tested against engine 1.5.3.

## 0.17.7

### Changed

- Built and tested against engine 1.5.2.

## 0.17.6

### Changed

- Built and tested against engine 1.5.1.

## 0.17.5

### Changed

- `@msb235/blits` is a peer at `^1.3.0`, where it was `^1.0.0`: the first engine with `bind`.

### Fixed

- Shared burst tags deliver each event to every attached driver, and malformed events are ignored.
- Bursts queued during emission wait for the next write. A failed probe drops the subject's frame
  and a failed emission still reports particles already born.
- Authored generators are restored before the next subject emits, and a subject detached in its
  position callback emits nothing. Kits with only custom channels support host rates and bursts.

- Live capture validates world-space placement and rejects shared rotation or tile generators.
- Dropping a source detaches all its emitters even if one binding fails to tear down.

- Rates above the safe particle-count range throw without corrupting the next frame's carry.

- A subject whose probe or `rate` throws in a `write` loses only its own particles that frame. The
  subjects before it lost theirs too, those after it lost the frame's time, and the authored values
  were not put back.
- Under `capture: 'write'`, a write whose capture throws still counts its time as played, so the
  first write after the host fixes the system no longer emits every second the failing writes
  covered at once.

## 0.17.4

### Changed

- Built and tested against engine 1.4.0.

## 0.17.3

### Changed

- An emitter cues and drops through the engine's `bind`, so a cue naming `subjects` or made after
  `drop` throws the engine's message, prefixed `blits:`.
- Needs `@msb235/blits` 1.3.0 or later, for `bind`: the peer range rises with the next engine release.

## 0.17.2

### Changed

- Built and tested against engine 1.2.0.

## 0.17.1

### Changed

- Built and tested against engine 1.1.1.

## 0.17.0

### Added

- `drive`'s `carry: 'float'` sums `rate` in doubles, as a host's own loop sums `rate * dt`, so it
  emits on the frames that loop does, a frame late where rounding leaves the sum a hair under a
  whole particle. A host can move its own emitter onto `rate` without moving a particle. The exact
  carry stays the default, since it emits the same however syncs split the time, across a `rebase`
  included, which a float sum does not.

### Changed

- A driver owes the mix time played since it was made, where its first write owed nothing. A
  driver made for a mix already playing emits for the frame after it was made, as an emitter
  started then would; on a mix that has not synced nothing changes.

## 0.16.0

### Breaking

- `@msb235/blits` is a peer at `^1.0.0`, where it was `^0.20.0`. Built and tested against engine
  1.0.0; nothing here uses what that release changed.

## 0.15.0

### Breaking

- `@msb235/blits` is a peer at `^0.20.0`, where it was `^0.19.0`. Built and tested against engine
  0.20.0; `write` owes by its `mix.played`.

### Fixed

- `write` owes what the mix's syncs played since the last write, `mix.played`, so a long frame
  emits no more than the mix's `maxDt` allows, as patches step. It emitted the whole gap. A seek no
  longer needs a `write` right after it: a seek back lost the frame after it, and a seek ahead made
  while the host was not syncing was emitted on resume. A frame that sets the rate and starts a
  ramp owes the ramp in full, where it came up short (4 particles where 5 were owed).

- Two drivers on one mix that share a `bursts` tag no longer lose each other's bursts. A drain
  takes every event under its tag, so the driver that wrote first dropped the bursts it drained for
  the other's subjects; it now hands them to that driver, which emits them at its next `write`.

## 0.14.0

### Breaking

- `@msb235/blits` is a peer at `^0.19.0`, where it was `^0.18.0`. Built and tested against engine
  0.19.0; nothing here uses what that release changed.

### Added

- `write` returns `quarks.emitted`, a map from each subject that emitted at that write to how many
  particles it did, bursts included. A host that does something per particle, such as a crackle
  sound, reads it rather than counting again. It still holds the other subjects' counts when
  `write` throws.
- `attach`'s `rate`, a number or a function asked every write, adds particles per second of the
  host's own to the pose's `rate`. No voice weight scales it, and it emits whether or not a voice
  plays.
- `quarks.burst(subject, n)` emits `n` particles at an attached subject on the next write, as
  `emitter.burst` does.
- `drive`'s `capture: 'write'` reads each system's start values at every write instead of once at
  `attach`, so a host can rescale or replace them live. `'attach'` stays the default.
- `attach`'s `frame: 'world'` emits at a pure translation, ignoring the emitter's world rotation
  and scale. `'emitter'` stays the default.
- `source.at(position, opts?)` takes `attach`'s other options.

### Fixed

- `write` no longer emits a particle a frame early when a subject's carry falls within a billionth
  of a particle of a whole one. The carry is now summed in twice a double's precision and floored
  exactly, where it added that much slack before flooring to absorb float drift.

## 0.13.0

### Breaking

- `@msb235/blits` is a peer at `^0.18.0`, where it was `^0.17.0`. Built and tested against engine
  0.18.0; nothing here uses what that release changed.

## 0.12.0

### Breaking

- `@msb235/blits` is a peer at `^0.17.0`, where it was `^0.16.0`. Built and tested against engine
  0.17.0; nothing here uses what that release changed.

## 0.11.1

### Fixed

- `write` no longer emits too few particles while the mix's rate ramps down: it bounded the
  frame's mix time by the rate at its end, not the higher of the two ends.

## 0.11.0

### Breaking

- `@msb235/blits` is a peer at `^0.16.0`, where it was `^0.15.0`. Built and tested against engine
  0.16.0; nothing here uses what that release changed.

## 0.10.1

### Fixed

- Built and tested against engine 0.15.1. The peer range, `^0.15.0`, is unchanged.

## 0.10.0

### Breaking

- `@msb235/blits` is a peer at `^0.15.0`, where it was `^0.14.0`. Engine 0.15.0 has breaking
  changes of its own, listed in its changelog.

## 0.9.0

### Breaking

- `@msb235/blits` is a peer at `^0.14.0`, where it was `^0.12.0`. Engine 0.13.0 has breaking
  changes of its own, listed in its changelog.

## 0.8.0

### Added

- `quarks.particles(options)` and `quarks.wire(system)` return a `Source`: a quarks system wired to
  the mix. `source.at(position)` adds an `Emitter`, an emission point that is the mix's subject for
  it, sharing the source's one system.
- `emitter.cue(spec)` cues a voice on that emitter alone; `emitter.burst(n)` emits `n` particles at
  the next `write`; `emitter.drop()` ends its voices, detaches it and drops its subject.
- `source.copy()` wires a clone of the system as a new source with no emitters, and `source.drop()`
  drops every emitter on it.

## 0.7.0

### Breaking

- `@msb235/blits` is a peer dependency, `^0.11.0`, where it was a dependency pinned to one
  version. The host installs the engine, so the driver and the host share one copy. Engine
  0.11.0 has breaking changes of its own, listed in its changelog: a voice now plays one pass
  unless given `loop`.

## 0.6.0

### Breaking

- `write()` takes nothing. It owes each subject its `rate` for the mix time since the last write,
  read from the mix: the first write owes nothing, a mix at half rate emits half, and time
  `rebase` took out or a seek ahead emits nothing. It took the frame's `dt` in ms.
- Pins `@msb235/blits` 0.10.0, which has the `mix.timestamp` it reads; that package's changelog
  has its breaking changes since 0.9.0.

## 0.5.0

### Breaking

- Pins `@msb235/blits` 0.9.0, whose breaking changes since 0.8.1 are in that package's changelog.

## 0.4.0

### Breaking

- Pins `@msb235/blits` 0.8.1, whose breaking changes since 0.7.1 are in that package's changelog.

### Added

- `channels` is typed `Kit<Emission>`, so it goes where the engine takes a kit with no cast.

## 0.3.1

### Fixed

- Pins `@msb235/blits` 0.7.1, whose fixes are in that package's changelog.

## 0.3.0

### Breaking

- Pins `@msb235/blits` 0.7.0, whose breaking changes since 0.6.0 are in that package's changelog.

## 0.2.0

### Breaking

- Pins `@msb235/blits` 0.6.0, whose breaking changes since 0.2.1 are in that package's changelog.

## 0.1.0

### Added

- `drive(mix, { kit, bursts? })`, `attach`, `detach` and `write`: a subject's `rate` emits particles
  at its position on a system it may share with other subjects, each born with its own subject's
  `speed`, `size`, `life` and `tint`; events tagged for bursts emit `count` more. `channels` holds
  the stock channels for those fields.
