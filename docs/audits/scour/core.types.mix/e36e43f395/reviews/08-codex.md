## A channel without a rest can still merge contributions
- where: src/types/channel.ts:22 (Channel.rest)
- scenario: Define a pose with an optional pair channel built with `vec([sum(), last<number>()])`. Cue two full-weight voices contributing `[2, 10]` and `[3, 20]`. The channel has no rest, but the pose is `[5, 20]`, because both admitted contributions are merged. The declaration says the lack of a rest makes the later voice replace the earlier one, which would yield `[3, 20]`.
- evidence: read
- severity: low
- fix:
- size: line
- cause: replacement arithmetic is attributed to the absence of a rest
- confidence: sure

## A trace with an exactly represented isolated value is marked approximate
- where: src/types/trace.ts:51 (Run.exact)
- scenario: Sum two 100 ms square waves of depth 1 with cycles 1 and -1, and trace from 25 to 75 ms. The sum is zero on both sides of 50 ms and -2 at 50 ms. The trace stores all three values at 50 ms, using the documented left limit, actual value, and right limit convention. Every interval is flat and exact, but the run reports `exact: false` and has no grid samples. The case is exercised in `test/engine/trace/trace.test.ts`.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts, test/engine/trace/trace.test.ts
- size: line
- cause: an isolated exact knot is still treated as unrepresentable
- confidence: sure

## The channel type allows a rest with no scaling operation
- where: src/types/channel.ts:25 (Channel.scale)
- scenario: Implement `Channel<number>` for a custom additive opacity or position channel, with `rest: 0`, `merge` and `lerp`, and omit `scale`. The declaration accepts it through `kit` and `mix`, but the first cue writing it throws even at full weight. The channel contract requires a scale with a rest, so the type should catch the missing operation at the channel definition.
- evidence: read
- severity: low
- fix:
- size: design
- cause: rest and scale are independently optional
- confidence: sure

## A clock-only transport wakes listeners even though the wake contract only describes mixes
- where: src/types/transport.ts:115 (Transport.onWake)
- scenario: Sync an empty transport, pause it, and sync again until `inert` is true. Subscribe to `onWake` and set `rate = 1`. The listener fires without a mix on the transport. The same clock-only behavior is used by seek. The signature's documentation should cover waking the transport's own clock, so drivers can rely on it when running a transport as a clock.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the wake contract omits clock-only use
- confidence: sure

## Seeking to the current numbered frame leaves a just-dropped mix detached
- where: src/types/transport.ts:127 (Transport.drop)
- scenario: Make a transport with history and a tape, attach a mix, sync, and save `transport.seq`. Drop the mix and immediately seek to `{ frame: savedSeq }`. A projection of that frame includes the dropped mix, as documented, but the seek takes the current-frame fast path before restoring membership. The mix stays detached and subsequent syncs do not advance it. Seeking to the same frame after another sync follows the restoration path.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: current-frame seek skips restoration of drops recorded on that frame
- confidence: sure

## An explicit numeric channel key can lose a velocity that inference finds
- where: src/types/mix.ts:698 (VelocityQuery.channel)
- scenario: Give `mix<string, { 0: number }>` a kit with `0: sum()`. Cue a tagged function patch with that kit and a velocity callback returning `{ 0: 1 }`, sync, and probe the subject. The patch derives its writes from Object.keys, so `mix.velocity(subject, { tag })` infers the string key and reads the velocity. Supplying the declared key `mix.velocity(subject, { tag, channel: 0 })` returns undefined because the write check compares numeric 0 against string '0'.
- evidence: read
- severity: low
- fix: src/values/motion/easing/velocity.ts
- size: function
- cause: explicit and inferred channel keys use different representations
- confidence: sure

## A bare clock keeps its ramp even when its transport explicitly requests play seeks
- where: src/types/transport.ts:13 (TransportOptions.seek)
- scenario: Build `transport({ seek: 'play' })` without history or members. Sync at 0, start a 100 ms ramp from rate 1 to 2, then seek to 200. The documented play behavior would run out the ramp while advancing there, as sync would. The clock-only seek jumps to 200 and leaves the full ramp, matching the jump behavior regardless of the option. The option contract needs to cover the bare-clock path.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the seek-mode documentation omits the clock-only exception
- confidence: sure

## Shared and standalone history options can be set together in the public type
- where: src/types/mix.ts:117 (MixOptions.transport)
- scenario: Reuse standalone mix options containing `history: { ms: 1000 }` and spread them into a new mix's options with a shared `transport` added. The call typechecks even though the transport is the sole owner of member history, and constructing the mix throws. Mutually exclusive option variants would catch the conflicting configuration at the call site.
- evidence: read
- severity: low
- fix:
- size: design
- cause: mutually exclusive options are represented as independent optional fields
- confidence: sure

## Files read

src/types/channel.ts
src/types/mix.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 8 findings, files read: 4 -->
