## Trace accepts numeric channel keys that its lookup rejects
- where: src/types/trace.ts:65 (NumberChannel)
- scenario: A pose typed as `{ 0: number }` with a `sum()` channel permits `trace.of(subject, 0)`. The mix builds its channel map from Object.keys and stores the string "0", and trace's cast to string leaves the argument as the number 0 at runtime. The declared call throws "the mix has no channel 0" instead of returning the run.
- evidence: read
- severity: low
- fix: src/engine/trace/trace.ts
- size: line
- cause: a type assertion substitutes for runtime key conversion
- confidence: sure

## Exact trace documentation gives the wrong overlap limit
- where: src/types/mix.ts:328 (Mix.trace)
- scenario: A caller layering five separately eased numeric contributions on a sum channel reads that exact bent traces are limited to four overlapping stretches. Trace allows up to eight fitted bends per stretch before choosing the grid, so five overlapping eligible stretches can still return an exact bent run.
- evidence: read
- severity: low
- fix:
- size: line
- cause: stale bend limit in the public contract
- confidence: sure

## Approximate trace documentation promises uniform point spacing
- where: src/types/trace.ts:50 (Run.exact)
- scenario: A sampled trace from 0 through 12 with grid 5 contains points at 0, 5, 10 and 12. A reader that reconstructs the times from the documented spacing places the last value at 15. The grid sets the sampling interval, with endpoints and any extra knots at their own times.
- evidence: read
- severity: low
- fix:
- size: line
- cause: grid interval described as spacing between all points
- confidence: sure

## Channel permits an additive rest without the scaling operation the mix requires
- where: src/types/channel.ts:29 (Channel.scale)
- scenario: A custom Channel<number> with rest 0, additive merge and a lerp, but no scale, type-checks and can be cued. At weight 0.5 a delta of 10 contributes all 10 because the mixer treats it as a rest-less, band-switched channel. The type should require scale when rest is supplied so the invalid channel is caught before use.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts
- size: design
- cause: rest and scale are independently optional
- confidence: sure

## Empty pose is typed as if its channel values were already initialized
- where: src/types/mix.ts:281 (Mix.pose)
- scenario: With a vector channel in `{ xy: [number, number] }`, `mix.pose().xy[0]` type-checks and throws, since the pose constructor initializes nonnumeric rests to undefined. The empty pose's type should expose the uninitialized value while still allowing the object to serve as a probe destination.
- evidence: read
- severity: medium
- fix: src/engine/fold/blank.ts, src/engine/mix/mixer.ts
- size: design
- cause: scratch pose shares the completed pose type
- confidence: sure

## Probe promises a required value on channels that can be absent
- where: src/types/mix.ts:272 (Mix.probe)
- scenario: Build a mix with pose type `{ label: string }` and `last<string>()`. With no voice contributing, `mix.probe(subject).label.toUpperCase()` type-checks but throws; the label has no rest and is undefined. `Projection.probe` at src/types/mix.ts:132 makes the same promise. The read types should expose absence on channels that have no rest.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/engine/mix/mixer.ts, src/engine/history/tape/project.ts
- size: design
- cause: pose output ignores whether each channel has a rest
- confidence: sure

## Subject callbacks receive never even when the caller specifies a subject type
- where: src/types/mix.ts:73 (MixOptions.keyOf)
- scenario: `mix<Part, Pose>(kit, { keyOf: part => part.id, labelOf: part => part.name })` fails because both callback parameters are inferred as never. Conversely, a callback explicitly annotated with an unrelated subject type is accepted and invoked with a Part at runtime. Both callbacks should receive the mix's subject type.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/mix/debug/watch.ts, src/engine/history/paging.ts
- size: design
- cause: options carry the host type but omit the subject type
- confidence: sure

## Horizon documentation promises seeks when history has no tape
- where: src/types/mix.ts:368 (Mix.horizon)
- scenario: A host enables `history: { ms: 1000 }` for projections and syncs the mix. It gets a finite horizon, then follows the documented guarantee and seeks to that time. The seek throws because history has no tape, even for a time in memory. `Transport.horizon` inherits the same guarantee at src/types/transport.ts:78. The horizon contract needs to qualify the guarantee for history without a tape.
- evidence: read
- severity: medium
- fix: src/types/transport.ts
- size: line
- cause: history retention is described as sufficient for seeking
- confidence: sure

## Sync documentation tells hosts to expect a throw for a clock reset
- where: src/types/mix.ts:211 (Mix.sync)
- scenario: After `sync(100)`, a host reports `sync(90)` without calling rebase. The documented exception never comes. The transport automatically rebases, leaves the backward gap uncounted and accepts 90 as its new timestamp, so a driver expecting to detect the reset by catching an exception misses it.
- evidence: read
- severity: low
- fix: src/types/transport.ts
- size: line
- cause: documentation describes a rejected reset where sync performs an implicit rebase
- confidence: sure

## Drop documentation promises release while pull still retains the subject
- where: src/types/mix.ts:490 (Mix.drop)
- scenario: A host without history pulls an object subject, drops it, and discards its own references without pulling again. The mix still holds the object in its last-pull list. Drop invalidates the cached chain head without clearing the remembered subject. The unconditional release guarantee conflicts with the cache lifetime documented under pull.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: drop's documentation omits pull's subject retention
- confidence: sure

## A symbol-keyed kit passes type checking but its channel is never folded
- where: src/types/channel.ts:52 (Kit)
- scenario: Define a pose with a unique symbol channel and give it `sum()`. The kit type accepts the channel, and cue's kit membership check can find it. The mixer builds its channel list with Object.keys, which omits the symbol, so even an empty probe lacks the advertised numeric rest. The public types should reject unsupported symbol channels or the mixer should enumerate and support them.
- evidence: read
- severity: low
- fix:
- size: design
- cause: keyof admits symbol keys that runtime enumeration omits
- confidence: sure

## Files read

src/types/channel.ts
src/types/mix.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 11 findings, files read: 4 -->
