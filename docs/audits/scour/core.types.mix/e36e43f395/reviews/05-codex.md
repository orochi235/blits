## Channel accepts a rest without the scale required to cue it
- where: src/types/channel.ts:24 (Channel)
- scenario: Adapt the glossary's custom numeric channel by supplying a rest and omitting its scale. The declaration accepts the channel and kit, but cueing the first patch that writes it throws. The channel type should require the companion scale where a rest is declared.
- evidence: read
- severity: medium
- fix: src/types/channel.ts
- size: design
- cause: rest and scale are independently optional
- confidence: sure

## Pull advertises rest-less numeric array channels it cannot read
- where: src/types/mix.ts:144 (Columns)
- scenario: Use the rest-less three-number last channel and looping keys from test/alias.test.ts and pull its p column into a three-element Float64Array. Columns accepts p, but pull infers a width of one from the channel and throws when the pose contains three numbers. It should support the advertised column or exclude it from the declared contract.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts, src/engine/fold/channels.ts
- size: design
- cause: column eligibility ignores channel width metadata
- confidence: sure

## Pose promises required values for channels that have no rest
- where: src/types/mix.ts:283 (Mix.pose)
- scenario: Call pose() on the mix with required p: number[] and last<number[]>() from test/alias.test.ts. TypeScript permits pose().p.length, but the initialized pose has no p value before any probe, so that access throws. The return type should allow absent values on rest-less channels.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/engine/mix/mixer.ts
- size: design
- cause: output buffer uses the complete subject pose type
- confidence: sure

## MixOptions accepts history that a shared transport mix rejects
- where: src/types/mix.ts:105 (MixOptions.transport)
- scenario: Reuse a standalone mix's history options while adding transport: shared to move it onto the common clock. The object typechecks, but mix() throws on the combination. MixOptions should require shared history to be configured on the transport.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, src/engine/mix/mixer.ts
- size: design
- cause: standalone and shared options are modeled as one shape
- confidence: sure

## A channel copy method loses its receiver when creating a pose
- where: src/types/channel.ts:43 (Channel.copy)
- scenario: Define a custom channel with copy(v) that reads this.rest, for example to preserve its configured vector width. Calling mix.pose() extracts the method and invokes it through the array of copiers, so this.rest is undefined. The fold reset path calls the same method with the channel as its receiver.
- evidence: read
- severity: medium
- fix: src/engine/fold/blank.ts
- size: line
- cause: pose construction stores unbound copy methods
- confidence: sure

## Skipping a write at rest can leave the last animated pose on screen
- where: src/types/mix.ts:405 (Mix.atRest)
- scenario: A render loop follows the advice to skip writing when atRest becomes true. It writes a nonzero offset in the last frame of a voice, then skips the write when that voice ends and the mix returns to zero. The target stays displaced. The API documentation should require writing the transition to rest before skipping further rest frames.
- evidence: read
- severity: medium
- fix: src/types/mix.ts, site/src/pages/mix.mdx, site/src/pages/guides/debugging.mdx
- size: line
- cause: current rest is presented as sufficient to skip output
- confidence: sure

## Trace reports clock-remapped keyframes as exact straight lines
- where: src/types/mix.ts:324 (Mix.trace)
- scenario: Cue two linear numeric stops on an unbounded sum channel and remap their voice clock with curve: 'ease-in'. Trace a window wholly inside the first pass after syncing. Projection reads the curved remapped phase, but the trace planner sees linear stops, ignores the remap, and extrapolates from two interior points with exact: true. The run should represent the remapped shape or use sampled output.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-plan.ts
- size: line
- cause: exact shape planning ignores voice clock remapping
- confidence: sure

## A sampled trace draws a slope into a known jump at the window end
- where: src/types/trace.ts:39 (Run)
- scenario: Cue a looping 100 ms square wave with depth 1 on a sum channel bounded to [-1, 1], and trace from 10 ms through its falling edge at 50 ms with the default grid. Bounds force sampling. The trace keeps +1 at 45 ms and only -1 at 50 ms, so it draws a ramp across the final five milliseconds. It should keep the left limit and the endpoint value as two points at 50 ms.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts, src/engine/trace/trace-plan.ts
- size: function
- cause: sampled endpoint uses only the post-jump value
- confidence: sure

## A later history preparation evicts an earlier prepared time
- where: src/types/transport.ts:64 (Transport.prepare)
- scenario: With a history store and both times outside memory, await prepare(100) and then prepare(200) before projecting at 100. No seek, read, or time advance has occurred, but the second load overwrites the first, so project(100) throws HistoryMiss. The retention contract should describe replacement, or the earlier preparation should stay usable.
- evidence: read
- severity: medium
- fix: src/types/transport.ts, src/engine/history/paging.ts
- size: function
- cause: one prepared-history slot for the transport
- confidence: sure

## Trace documentation excludes waves from exact runs
- where: src/types/mix.ts:324 (Mix.trace)
- scenario: Trace an already-playing triangle wave on an unbounded sum channel with numeric weight. The public contract says exact runs require keys or a tween, so a caller expects grid samples. The planner recognizes wave patches and returns exact straight segments at quarter-cycle breakpoints. The contract should describe when waves produce exact runs.
- evidence: read
- severity: low
- fix: src/types/mix.ts
- size: line
- cause: exact trace documentation omits the wave planner
- confidence: sure

## A dropped mix reports later transport frame timestamps
- where: src/types/transport.ts:117 (Transport.drop)
- scenario: Sync two mixes on one transport at host time 100, drop one, and sync the remaining mix at 200. The dropped mix's now stays frozen but its timestamp reads 200 and its seq has advanced, even though its last sync was at 100. A dropped mix should report the frame and host timestamp it stood at on removal.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/time/transport/transport.ts
- size: function
- cause: only mix time is snapshotted on drop
- confidence: sure

## Files read

src/types/channel.ts
src/types/mix.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 11 findings, files read: 4 -->
