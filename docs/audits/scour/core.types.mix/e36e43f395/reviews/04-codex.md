## A channel with rest can omit scale and still typecheck
- where: src/types/channel.ts:29 (Channel)
- scenario: Define a custom numeric channel with rest 0, addition as merge, and lerp, but forget scale. The kit typechecks, then the first cue writing that channel throws in fitsKit. The declaration should require scale when rest is supplied.
- evidence: read
- severity: medium
- fix: src/engine/fold/channels.ts, src/engine/fold/vec/vec.ts, src/engine/fold/vec/vecwide.ts
- size: design
- cause: independently optional rest and scale
- confidence: sure

## Mix options accept history that the selected transport forbids
- where: src/types/mix.ts:108 (MixOptions)
- scenario: Reuse options containing history and spread in a shared transport, for example `mix(k, { ...opts, transport: t })`. The call typechecks, then the mixer constructor throws because only the transport can own history. The options should reject that combination at compile time.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts, src/types/transport.ts
- size: design
- cause: independently optional history and transport
- confidence: sure

## Pose readers promise required values even where a channel has no rest
- where: src/types/mix.ts:275 (Mix.probe, Mix.pose, Projection.probe)
- scenario: Make a mix for `{ x: number }` with the stock `last<number>()` channel, as used by the Channel explainer. Without a contributing voice, `mix.probe(subject).x.toFixed()` typechecks and throws because x is undefined. `pose()` and projection probes make the same promise. The read type should account for a rest-less channel's missing value.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/engine/mix/mixer.ts
- size: design
- cause: one pose type for channel values and unconditional reads
- confidence: sure

## Pull offers columns for custom tuples it cannot write
- where: src/types/mix.ts:144 (Columns)
- scenario: Define a rest-less `Channel<[number, number]>` with a replacement merge and a custom interpolator. Cue a patch that yields [10, 20] and pull x into an array with two places per subject. The declaration offers x as a column, but the engine gets its width from the missing rest or a private stock-channel registration, defaults to one, and throws on the tuple. The contract must expose the width or exclude unsupported channels.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/engine/fold/channels.ts, src/engine/lanes/pull/pull.ts
- size: design
- cause: column eligibility ignores how width is determined
- confidence: sure

## A typed host can be omitted even when a weight signal needs it
- where: src/types/mix.ts:32 (MixOptions.host)
- scenario: Declare a mix with host type `{ gain: number }` and omit the options. Cue a voice weighted by `input<I, { gain: number }>((_, setting) => setting.host.gain)`. Cueing accepts the signal and a probe throws because the setting received undefined. Require the host when the mix type promises one.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: design
- cause: host optional regardless of H
- confidence: sure

## Run's interpolation instructions omit bends
- where: src/types/trace.ts:37 (Run)
- scenario: Ask for a trace with bends over the ease-in from 10 to 0 in the trace tests. The run reports exact and gives only the stretch endpoints and its bend. Following the Run description and drawing a straight line between those points gives the wrong midpoint. The interpolation instructions should include the bend offset.
- evidence: read
- severity: low
- size: line
- cause: straight-line contract predates bends
- confidence: sure

## Shared transport onSeek promises notification for a mix call that throws
- where: src/types/transport.ts:114 (Transport.onSeek)
- scenario: Subscribe to a transport's onSeek and follow the declared “seek of … any mix on it” by calling seek on a member with shared tape history. The member throws before moving the clock or notifying the listener. Its public contract should direct callers to seek on the transport.
- evidence: read
- severity: low
- fix: src/types/mix.ts
- size: line
- cause: listener description contradicts shared clock ownership
- confidence: sure

## Files read

src/types/channel.ts
src/types/mix.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 7 findings, files read: 4 -->
