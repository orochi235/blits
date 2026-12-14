## A mix can promise a typed host to patches without supplying one
- where: src/types/mix.ts:38 (MixOptions.host)
- scenario: Create `mix<string, { x: number }, { offset: number }>(kit({ x: sum() }))` and cue a patch whose `at` reads `setting.host.offset`. Both calls typecheck, but the first probe of the voice throws because the voice receives undefined as its host. Construction should require the host when the patch is promised one, or the setting should expose its possible absence.
- evidence: read
- severity: medium
- fix: src/types/patch.ts, src/engine/mix/mixer.ts, src/lean.ts
- size: design
- cause: optional host paired with a required callback value
- confidence: sure

## A kit can accept a channel whose arithmetic cannot handle the pose's values
- where: src/types/channel.ts:27 (Channel.merge)
- scenario: Assign a custom `Channel<string>` to the `label` field of a `Kit<{ label: string | number }>`, then cue a patch that writes numeric labels. TypeScript's method bivariance permits the assignment. If the channel's `merge` calls `b.toLowerCase()`, folding a numeric label throws. The kit should reject a channel whose operations accept only a subset of the values the patch may write.
- evidence: read
- severity: medium
- size: design
- cause: bivariant arithmetic parameters
- confidence: sure

## An own non-enumerable kit channel disappears during mix construction
- where: src/types/channel.ts:53 (Kit)
- scenario: Start with `const channels = { x: sum() }` and hide the channel from generic object enumeration with `Object.defineProperty(channels, 'x', { enumerable: false })`. The object still satisfies the kit type and passes `kit`. Cue validation recognizes the own channel, but the mixer derives its slots from `Object.keys`, so that same channel has no slot and its rest is absent from the declared pose. Include own channels consistently or reject this descriptor during kit validation.
- evidence: read
- severity: low
- fix: src/engine/fold/channels.ts
- size: function
- cause: own property and enumerable key checks disagree
- confidence: sure

## A trace can combine inputs from before and after a slider moves
- where: src/types/trace.ts:74 (Trace)
- scenario: Use a documented `level` slider to weight a looping voice that writes both `x` and `y`. Read `trace.of(subject, 'x')` with the level at 0.25, call `level.set(0.75)` without a sync, cue, or touch, then read `y` from the same trace. Cached poses keep the old weight while any times first sampled after the change use the new weight. If the two channels share every sample time, the second read is entirely stale even though a fresh projection sees 0.75. A trace should use a consistent snapshot or invalidate its samples when the input changes.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/engine/trace/trace.ts
- size: function
- cause: trace keys cache invalidation only on explicit touch
- confidence: sure

## A paused frame can need preparation while its mix time is still in memory
- where: src/types/transport.ts:60 (Transport.prepare)
- scenario: Reproduce the paging-frames test on a transport with a store. Pause at mix time 100 across several syncs, resume, and advance until the older paused frames have been paged while mix time 100 is still available. Skipping preparation as documented for an in-memory time makes `project({ frame })` throw for one of those frames. Preparing that frame or its time loads it. The contract should distinguish whether a numbered frame is in memory from whether its mix time is.
- evidence: read
- severity: medium
- size: line
- cause: frame retention described only in terms of mix time
- confidence: sure

## The fixed-step option overpromises frame-rate independence for weight-dependent patches
- where: src/types/mix.ts:58 (MixOptions.stepMs)
- scenario: A fixed-step patch adds `setting.weight * dt` to its state, and its voice fades in over 100 ms. Dense probes during the fade integrate intermediate weights. A single probe at 100 ms catches up each due step using the final weight, even without `maxDt`. The option should qualify its guarantee for callbacks that read frame-level inputs.
- evidence: read
- severity: medium
- size: line
- cause: frame weight reused across catch-up steps
- confidence: sure

## Fixed-step event timing is promised for events sent by the frame callback
- where: src/types/mix.ts:610 (Mix.drain)
- scenario: Configure `stepMs: 10` on a patch that sends a sample from `at`, then probe at 15 and 35 ms. The messages are produced and stamped at those probe times. Probing at 20 and 40 ms changes the stamps, even though `drain` says that with fixed steps each event carries the end of its interval and is independent of probe spacing. Limit the guarantee to events sent from fixed steps.
- evidence: read
- severity: low
- size: line
- cause: step event timing generalized to all patch events
- confidence: sure

## A pair of square waves yields a representable trace marked inexact
- where: src/types/trace.ts:56 (Run.exact)
- scenario: Sum two 100 ms square waves of depth 1 on one channel, one with one forward cycle and the other with one backward cycle starting at phase 1. With both voices starting together, trace the window 25 to 75 ms. Their sum is 0 on either side of 50 ms and -2 at 50 ms. The run can express this exactly with the three documented points at the jump, but its builder explicitly clears `exact` when the value at the knot differs from both limits.
- evidence: read
- severity: low
- fix: src/engine/trace/trace.ts
- size: line
- cause: an isolated knot value is treated as approximation
- confidence: sure

## Projecting a prepared transport time changes the live history window
- where: src/types/transport.ts:24 (TransportProjection)
- scenario: After enough syncs to page early frames, record `transport.horizon`, prepare an older time, and call `transport.project(oldTime)`. The projection restores the prepared frames, marks and pace to the live transport and lowers the live horizon. The clock stays put, but a subsequent history query can now succeed where it would have thrown. The public contract should state the live history side effect or the read should hydrate a copy.
- evidence: read
- severity: low
- fix: src/types/mix.ts, src/engine/history/tape/project.ts, src/engine/history/unpage.ts
- size: design
- cause: historical projection hydrates the original transport
- confidence: sure

## A detached mix cannot project the time where its own probe still reads
- where: src/types/mix.ts:320 (Mix.project)
- scenario: Sync a transport with no history and a member playing a constant voice, then drop the member. The member's `now` and `probe` remain available at the drop time. Calling `member.project(member.now)` throws that the mix is not on the transport, even though projecting a mix's own time is documented to read what its probe does. The mix already has a detached projection path used by the debugger.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts
- size: function
- cause: detached reads routed through live membership
- confidence: sure

## The mix options admit a history configuration that construction always rejects
- where: src/types/mix.ts:116 (MixOptions.transport)
- scenario: Reuse ordinary mix defaults that include `history` by calling `mix(kit, { ...defaults, transport: shared })`. Both settings typecheck, but construction always throws, including when both histories have identical values. Declare the standalone and shared transport options as exclusive variants so the invalid combination is caught at the call.
- evidence: read
- severity: low
- size: design
- cause: mutually exclusive options declared independently
- confidence: sure

## Files read

src/types/channel.ts
src/types/mix.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 11 findings, files read: 4 -->
