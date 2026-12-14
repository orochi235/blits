## The trace point format assigns the wrong value to a left-continuous jump
- where: src/types/trace.ts:39 (Run)
- scenario: Trace a square wave with phase 0.75 and cycles -1 over 0–90 ms. At its 25 ms jump the run has two points, with a left limit of -1 and a right limit of 1, but the mix still reads -1 at 25 ms. The stated two-point convention tells a reader to return 1 at that exact time.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts, test/engine/trace/trace.test.ts
- size: function
- cause: no encoded distinction between left- and right-continuous two-point jumps
- confidence: sure

## A trace with a fully represented isolated value violates the documented exact flag
- where: src/types/trace.ts:52 (Run.exact)
- scenario: Sum two 100 ms square waves of depth 1 with cycles 1 and -1 and trace 25–75 ms. The points represent 0 on both sides and -2 at exactly 50 ms, but exact is false even though those points reproduce the mix throughout the window without grid samples. A consumer that rejects approximate runs discards this fully represented result.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the flag documentation omits the isolated-breakpoint exception exercised by the trace tests
- confidence: sure

## Transport mark queries point callers to a projection that cannot read marks
- where: src/types/transport.ts:96 (Transport.marks)
- scenario: Drop a mix from a transport with history and try to recover its earlier marks. marks omits them and its comment directs callers to project, but project only exposes of(mix), whose result has probe and assess. Seeking back and querying marks on the transport can read those marks.
- evidence: read
- severity: low
- fix:
- size: line
- cause: transport mark documentation conflates reading a dropped mix's pose with listing its marks
- confidence: sure

## Rest-less channels can combine voices despite the replacement contract
- where: src/types/channel.ts:22 (Channel.rest)
- scenario: Define a rest-less numeric channel with merge: Math.max for a highlight that can be absent. Cue a voice contributing 0.8 and then one contributing 0.4, both at full weight. The channel documentation says a rest-less channel replaces, which suggests 0.4. The fold takes 0.8 from the first voice and calls merge with the second, so probe returns 0.8.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the documentation conflates weight gating with the merge operation
- confidence: sure

## Rest-less channels accept a fold hook that probes silently ignore
- where: src/types/channel.ts:37 (Channel.fold)
- scenario: Define a rest-less channel for an optional object-valued field and supply fold as the documented in-place fast path. The type accepts the channel and cue accepts voices writing it. Once a second voice is active, probe uses merge and never invokes fold. A rest-less channel cannot satisfy the documented merge(into, scale(v, w)) equivalence because scale is documented as absent for that same channel.
- evidence: read
- severity: low
- fix:
- size: design
- cause: fold is available on the rest-less channel shape even though the weighted fold requires a rest and scale
- confidence: sure

## Trace reads can mix two voice rates during their documented lifetime
- where: src/types/trace.ts:74 (Trace)
- scenario: Sample a moving keys voice with trace(0, 90).of('a', 'x'), set its handle rate to 0, then read the same subject and a fresh subject from that Trace before syncing, cueing or touching the mix. The cached subject still gets poses from the moving voice while the fresh subject is projected with the stopped voice. Both subjects were otherwise identical and the documentation still says the trace is valid.
- evidence: read
- severity: medium
- fix: src/types/mix.ts
- size: line
- cause: a lazy trace caches poses per subject and the lifetime omits voice edits
- confidence: sure

## Fixed-step event timing is documented as independent of probe cadence even with a step cap
- where: src/types/mix.ts:610 (Mix.drain)
- scenario: Set stepMs and maxDt to 10 ms and send an event from every step. Sync and probe at 0 and 30 ms and drain receives only the step at 30 ms. Sync and probe every 10 ms instead and drain also receives events for 10 and 20 ms. The event docs promise that what is sent and when is independent of probe spacing, while MixOptions.stepMs documents the cap that causes this difference.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the drain guarantee omits the fixed-step cap
- confidence: sure

## Files read

src/types/channel.ts
src/types/mix.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 7 findings, files read: 4 -->
