# Changelog

This package follows [semver](https://semver.org). Below 1.0.0, a breaking change bumps the minor
version and everything else the patch. The release workflow refuses a `tone-v*` tag with no
section here.

## 0.14.4

### Changed

- Built and tested against engine 3.3.0.

## 0.14.3

### Fixed

- A write that starts at a jump, such as a voice just cued or a loop's boundary, steps to the new value. On a native
  `AudioParam` it could bend or lose the ramp already playing up to it.
- Making a driver no longer adds a seek listener to the mix, which one refused inside a patch left behind.
- `cancel` called inside a patch is refused whole. It detached the targets and left the booked notes to play, and a
  second `cancel` did nothing.
- A `write` some time after a sync, with the mix running back, writes the pose at its own time, not the sync's.
- A rate ramp that ends in a pause reads a patch of your own about twice per `grid` step at most. One `write` could
  read it nearly a million times.
- A mix with a `grid`, its own or its transport's, is written as the steps it shows, each at its boundary, not as
  ramps between samples.
- A curve that bends within microseconds, such as a sine of several kHz, keeps to 1/10,000 of its size, at the cost of
  more ramps. It could stand twelve times that off.
- A bump in an easing of your own is no longer flattened where it falls between a curve's few checks. A curve is now
  checked at least every `grid` ms.
- `wire` drives a parameter whose kit channel is a non-enumerable property, as the mix folds one.
- `wire` leaves a parameter alone when its channel holds a list, such as a `vec` or a color. It reserved the parameter and
  cut the host's automation on it, and never wrote a value.
- A sound's `drop` called inside a patch is refused whole. It unwired the node and left the voices playing, and a second
  `drop` did nothing.
- A sound's `drop` that the tape plays again after a seek back ends the voices the seek restored. They played on.
- A copy of a `Player` still loading gets the sample when the load ends. It stayed silent for good.

## 0.14.2

### Changed

- Built and tested against engine 3.1.1.

## 0.14.1

### Changed

- Built and tested against engine 3.1.0.

## 0.14.0

### Breaking

- **Types only:** a sound's `cue` takes a patch written for sounds, on a mix of `unknown` too, and refuses one written for
  another kind of subject.

### Changed

- The `@msb235/blits` peer range takes 3.x as well as 1.3 and 2.x.

## 0.13.0

### Breaking

- **Types only:** `wire`, `synth`, `polySynth`, `oscillator` and `noise` fail to typecheck on a driver whose mix's subject
  type can't hold a `Sound`. Such a mix took one before and threw once a patch read a field
  the sound doesn't have. A mix of `unknown`, or of a union with `Sound`, is unchanged.

### Fixed

- Automation preserves the curve leading into a seek and steps after a gap. Decibel fitting
  respects the parameter’s conversion setting and follows the actual excursion of sine curves.
  Restarting a paused clock keeps the requested audio sampling resolution.
- Audio targets have one active attachment. Dropping or cancelling a sound leaves replacement
  automation alone and holds any additional targets attached to the sound’s subject.
- Sound copies use the source context and carry a loaded Player’s samples. Pass a copy recipe to
  `wire` for a subclass with a custom constructor.

- A spring, glide, or fling is written as ramps that follow its curve until it settles, on an
  engine whose `mix.trace` knows them (the engine's next release), rather than read every `grid`
  ms. A glide with bounds and an undamped spring still are.

## 0.12.17

### Changed

- Built and tested against engine 1.11.0.

## 0.12.16

### Fixed

- Bound cues use `BoundSpec` and reject target predicates because the subject is already fixed.

- Automation keeps the two sides of a jump without scheduling values that occur only at the
  instant of the jump.

## 0.12.15

### Fixed

- Automation waits for a valid clock mapping and starts at the actual write time. A reversal
  keeps the forward part of the lookahead, and a rate ramp samples at the slower edge.
- Automation holds across gaps without numeric values, and decibel targets follow decibel
  curves even though the audio engine ramps linear gain.

- Factories and copies validate the driver before allocating nodes. PolySynth copies preserve
  subclasses. Dropping an older sound cannot reset a newer wiring's parameters.
- Undefined optional targets are ignored, and a target error no longer interrupts teardown of
  other targets, nodes, or voices.

- A hold uses the closest scheduled breakpoint, and short eased curves are subdivided to the
  same accuracy as longer curves.

## 0.12.14

### Changed

- Built and tested against engine 1.8.2.

## 0.12.13

### Changed

- Built and tested against engine 1.8.1.

## 0.12.12

### Changed

- Built and tested against engine 1.8.0.

## 0.12.11

### Changed

- Built and tested against engine 1.7.0.

## 0.12.10

### Changed

- Built and tested against engine 1.6.0.

## 0.12.9

### Changed

- Built and tested against engine 1.5.3.

## 0.12.8

### Changed

- Built and tested against engine 1.5.2.

## 0.12.7

### Changed

- Built and tested against engine 1.5.1.

## 0.12.6

### Fixed

- `attach` on a cancelled driver throws, as `wire` does, where it kept the subject and never
  played it.

### Changed

- `@msb235/blits` is a peer at `^1.3.0`, where it was `^1.0.0`: the first engine with `bind`.

## 0.12.5

### Changed

- Built and tested against engine 1.4.0.

## 0.12.4

### Changed

- A sound cues and drops through the engine's `bind`, so a cue naming `subjects` or made after
  `drop` throws the engine's message, prefixed `blits:`.
- Needs `@msb235/blits` 1.3.0 or later, for `bind`: the peer range rises with the next engine release.
- `take` returns the engine's `Taken`, the same shape as before, and its doc gives `lateBy` in ms.

## 0.12.3

### Changed

- Built and tested against engine 1.2.0.

## 0.12.2

### Changed

- Built and tested against engine 1.1.1.

## 0.12.1

### Added

- A fade, a sine `wave`, and a voice whose rate is ramping play as curves, where they were read
  every `grid` ms, against an engine whose `mix.trace` knows them (engine 1.1.0). At a 25 ms
  `grid` the test scene's retimed sweep stays within 0.04 Hz, where it was 0.1.

## 0.12.0

### Breaking

- `@msb235/blits` is a peer at `^1.0.0`, where it was `^0.20.0`. Built and tested against engine
  1.0.0; nothing here uses what that release changed.

## 0.11.0

### Breaking

- `@msb235/blits` is a peer at `^0.20.0`, where it was `^0.19.0`. Built and tested against engine
  0.20.0; nothing here uses what that release changed.

### Fixed

- A sound's node can be wired again once the sound is detached. `detach` left the node marked as
  wired, so `wire` threw that it was already wired, from this driver or any other. Dropping the
  detached sound afterward no longer puts its base back on a node another sound now wires.

## 0.10.0

### Breaking

- `@msb235/blits` is a peer at `^0.19.0`, where it was `^0.18.0`. Built and tested against engine
  0.19.0; `write` uses its `mix.time`, `mix.when` and `trace`'s `bends`.

### Added

- An eased `keys` stop and a tween's stretch are written as the curve the mix plays, at any
  `grid`, where they were read every `grid` ms: ramps that stand no further off the curve than
  1/10,000 of its size. On the tests' sweep the worst error at a 25 ms grid fell from 1.8 Hz to
  0.08, and the sweep alone stays within 0.04 Hz at any grid.

### Fixed

- Curves land where the mix will be while `mix.rate` ramps. The driver converted mix time with the
  rate as it stood at each `write`, which drifted 3.6 Hz on the tests' sweep for a ramp from 1 to
  0.5 over 600 ms; it now converts through the ramp, within 0.04 Hz.
- A `write`, `detach`, `cancel` or `drop` whose hold fell within a microsecond of a point the last
  `write` scheduled lost the line into that point, and could flatten the curve before it. The hold
  now lands on the point.

## 0.9.0

### Breaking

- `@msb235/blits` is a peer at `^0.18.0`, where it was `^0.17.0`. Built and tested against engine
  0.18.0; nothing here uses what that release changed.

## 0.8.0

### Breaking

- `@msb235/blits` is a peer at `^0.17.0`, where it was `^0.16.0`. Built and tested against engine
  0.17.0; nothing here uses what that release changed.

## 0.7.1

### Fixed

- A node wired by a cancelled driver can be wired by the driver that replaces it. `cancel` left
  it marked as wired, so `wire` threw that it was already wired.

## 0.7.0

### Breaking

- `@msb235/blits` is a peer at `^0.16.0`, where it was `^0.15.1`. Built and tested against engine
  0.16.0; nothing here uses what that release changed.

## 0.6.0

### Breaking

- `@msb235/blits` is a peer at `^0.15.1`, where it was `^0.15.0`: `write` reads the mix through
  the engine's `mix.trace`, which 0.15.1 adds. Where a `keys` voice's shape is known, its
  breakpoints are scheduled as they are, exact at any `grid`, and a jump as `setValueAtTime`;
  anywhere else the mix is still read every `grid` ms. On the tests' sweep the worst error at the default grid fell from 0.68 Hz to 0.12.
- `Target` needs `setValueAtTime`. Tone's `Param` and `Signal` and a native `AudioParam` have it.

## 0.5.0

### Breaking

- `@msb235/blits` is a peer at `^0.15.0`, where it was `^0.14.0`. Engine 0.15.0 has breaking
  changes of its own, listed in its changelog.

## 0.4.0

### Breaking

- `@msb235/blits` is a peer at `^0.14.0`, where it was `^0.12.0`. Engine 0.13.0 has breaking
  changes of its own, listed in its changelog.

## 0.3.0

### Added

- `tone.wire(node)` wires any Tone node to the mix as a `Sound`, the mix's subject for it. Each of
  the node's parameters with a channel of its name in the kit is driven, moved from the value it had
  when wired: added to for a channel resting at 0, scaled for one resting at 1.
- `tone.synth`, `polySynth`, `oscillator` and `noise` build that class from Tone's options and wire
  it.
- `sound.cue(spec)` cues a voice on that sound alone; `sound.copy()` wires a new node built from its
  settings; `sound.drop()` ends its voices, puts its parameters back and drops its subject.
- `channels`: `detune` and `volume` as `sum()`, `gain` as `mul()`.
- `kit` on `drive`'s options, which `wire` reads.

## 0.2.0

### Breaking

- `@msb235/blits` is a peer dependency, `^0.11.0`, where it was a dependency pinned to one
  version. The host installs the engine, so the driver and the host share one copy. Engine
  0.11.0 has breaking changes of its own, listed in its changelog: a voice now plays one pass
  unless given `loop`.

## 0.1.0

### Added

- `drive(mix, options?)`, `attach`, `detach`, `write`, and `cancel`: each `write` reads the mix
  ahead on a grid and schedules a subject's channels as linear ramps on the Tone parameters bound
  to them, and `take` is handed each hit and mark before it comes, at its time on the audio clock.
  Pins `@msb235/blits` 0.10.0.
