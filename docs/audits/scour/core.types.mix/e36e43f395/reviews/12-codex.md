## Kit removes null even when it is a channel value
- where: src/types/channel.ts:55 (Kit)
- scenario: Define an optional replacement channel `selection?: string | null`, with null clearing a selection and omission leaving the prior voice's selection alone. The kit requires `Channel<string>`, so a `last<string | null>()` channel cannot be supplied because its merge and lerp can return null. The engine treats only undefined as absent and can fold a null replacement value.
- evidence: read
- severity: medium
- size: design
- cause: NonNullable removes both null and undefined
- confidence: sure

## Seeking to the current numbered frame does not advance seq
- where: src/types/mix.ts:429 (Mix.seq)
- scenario: With a history tape, call `m.seek({ frame: m.seq })` after a sync. The seek returns without ticking and `m.seq` keeps its old value, despite the documented guarantee that each seek begins a higher-numbered frame. An observer using seq to distinguish seeks can treat the notification as a duplicate.
- evidence: read
- severity: low
- size: line
- cause: frame increment guarantee omits the current-frame seek
- confidence: sure

## A required host type can be selected without supplying a host
- where: src/types/mix.ts:38 (MixOptions.host)
- scenario: Build `mix<string, Pose, { gain: number }>(K)` and cue a `patch<string, Pose, void, { gain: number }>` whose callback returns `{ x: setting.host.gain }` and declares `writes: ['x']`. This typechecks because host is optional at construction and required in Setting. The cue accepts a patch that supplies no reads list, and the first active probe throws while reading gain from undefined.
- evidence: read
- severity: medium
- fix: src/types/patch.ts, src/engine/mix/mixer.ts
- size: design
- cause: optional constructor host paired with a required callback host type
- confidence: sure

## Exact square-wave traces can be flagged as sampled at an isolated breakpoint
- where: src/types/trace.ts:52 (Run.exact)
- scenario: Sum two 100 ms square waves of depth 1 cycling in opposite directions, and trace 25–75 ms. The run represents zero on both sides of 50 ms and -2 at 50 ms with the documented three-point encoding. The implementation sets exact to false solely because the breakpoint value differs from both limits, even though it used the exact straight stretches and the run represents the whole window. The isolated-breakpoint test asserts this false result, so the published exactness contract disagrees with intentional behavior.
- evidence: read
- severity: low
- size: line
- cause: exact inferred false when the middle point differs from both limits
- confidence: sure

## A bare clock jumps forward even with seek set to play
- where: src/types/transport.ts:13 (TransportOptions.seek)
- scenario: Make `transport({ seek: 'play' })` without a member or history, sync at 0, start a 100 ms ramp from rate 1 to 2, and seek to mix time 500. The bare clock seek keeps the ramp under way and the rate at 1. The documented play mode says the ramp runs out on the way, which would leave rate 2. The bare-clock test explicitly relies on preserving the ramp.
- evidence: read
- severity: low
- size: line
- cause: seek mode docs omit the bare-clock exception
- confidence: sure

## Paused host time counts toward prepared history expiry
- where: src/types/transport.ts:60 (Transport.prepare)
- scenario: With a store, a tape, and history.ms of 100, sync every 10 ms through time 500, pause, and prepare time 100. After several seconds of paused syncs, resume at rate 1 and sync another 20 ms. When the advancing history boundary pages more frames, it discards the prepared copy based on elapsed host time. A seek to 100 can now throw HistoryMiss even though only 20 ms of the promised 100 ms of mix time have elapsed.
- evidence: read
- severity: low
- size: line
- cause: preparation docs omit host-time aging
- confidence: sure

## Files read

src/types/channel.ts
src/types/mix.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 6 findings, files read: 4 -->
