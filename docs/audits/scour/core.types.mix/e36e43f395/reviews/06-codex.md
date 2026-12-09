## Channel permits a rest without the scale function cue requires
- where: src/types/channel.ts:25 (Channel)
- scenario: Define a custom numeric channel with rest 0, addition for merge, and linear interpolation for lerp. The object satisfies Channel<number>, but cue throws when the patch writes that channel because scale is missing. The channel type should require scale when it declares a rest.
- evidence: read
- severity: medium
- fix: src/engine/fold/channels.ts, src/engine/fold/vec/vec.ts, src/engine/fold/vec/vecwide.ts
- size: design
- cause: rest and scale are independently optional
- confidence: sure

## MixOptions accepts history on a shared transport even though the constructor rejects it
- where: src/types/mix.ts:108 (MixOptions)
- scenario: Move a standalone mix configured with history onto a shared transport by adding transport to its options. The resulting options typecheck, but constructing the mix throws because history belongs on the transport. The options type should reject the combination.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: design
- cause: independent options for mutually exclusive history ownership
- confidence: sure

## Pull rejects numeric tuples on rest-less custom channels
- where: src/types/mix.ts:143 (Columns)
- scenario: Use last<readonly [number, number]>() for a position channel and cue a patch contributing [1, 2]. Probe reads the pair, and Columns accepts a two-element Float64Array for it. Pull throws because axesOf defaults to one for this channel and the writer rejects the two-element pose. The documented pull contract accepts numeric arrays.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts, src/engine/fold/channels.ts, src/types/channel.ts
- size: design
- cause: pull assumes width is available from the rest or private width metadata
- confidence: sure

## Pose reads promise required properties even when a channel has no contribution
- where: src/types/mix.ts:275 (Mix.probe)
- scenario: Define { label: string } with last<string>() and probe before any voice contributes. Calling probe(subject).label.toUpperCase() typechecks and throws because the label is undefined. Projection.probe makes the same promise, and pose() also declares a required label even though last has no rest. Read types should expose possible absence.
- evidence: read
- severity: medium
- fix: src/types/channel.ts, src/engine/mix/probe.ts, src/engine/history/tape/project.ts
- size: design
- cause: output types use the channel value shape without considering rest
- confidence: sure

## Mix.prepare omits the shared-transport restriction
- where: src/types/mix.ts:373 (Mix.prepare)
- scenario: Follow the seek documentation's instruction to prepare an older time for a mix on a shared transport with a history store. Calling mix.prepare(time) throws synchronously even though the API declares a Promise. The preparation must go through transport.prepare(time), and the shared-clock restriction in MixOptions does not list prepare.
- evidence: read
- severity: low
- fix: src/engine/mix/mixer.ts
- size: line
- cause: shared-clock operation missing from the documented restrictions
- confidence: sure

## A dropped mix still accepts position mutations
- where: src/types/transport.ts:117 (Transport.drop)
- scenario: Plot subjects, drop their mix from the transport, then let a position update already queued by the host call mix.put(subject, x, y). It succeeds, writes the plot array, and invalidates the mix's lanes. The dropped mix is documented as frozen and closed to calls. Plot, place, and moved likewise bypass the dropped check.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts
- size: function
- cause: position writes bypass the attachment guard
- confidence: sure

## A trace of one timestamp reports an exact sample as approximate
- where: src/types/trace.ts:53 (Run.exact)
- scenario: Cue a function patch on a sum channel, sync, and inspect trace(now, now).of(subject, 'x'). The run contains the actual projected value at its sole timestamp, but exact is false because the planner cannot certify the function's shape. There is no interval to approximate, so the run agrees with the mix everywhere in the window.
- evidence: read
- severity: low
- fix: src/engine/trace/trace.ts
- size: line
- cause: single-point exactness inherits interval shape eligibility
- confidence: sure

## A second prepare can discard history that an earlier prepare promised to keep
- where: src/types/transport.ts:57 (Transport.prepare)
- scenario: With a history store and both times older than memory, await prepare(1000), then await prepare(1500), then seek(1000) without any intervening sync or read. The second load replaces the first, and seek throws HistoryMiss. The documented retention should keep the earlier preparation available because it has neither been read nor expired. Concurrent loads can produce the same result in completion order.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/history/unpage.ts
- size: function
- cause: every load overwrites the single prepared range
- confidence: sure

## Fixed-interval steps can give different results at different frame rates under maxDt
- where: src/types/mix.ts:52 (MixOptions.stepMs)
- scenario: Use a step that increments a counter with stepMs 10 and maxDt 20. Starting from the same frame, probe at 10, 20 and 30 ms in one run, and only at 30 ms in another. The first run increments three times and the second twice because the cap discards the oldest due step. The documentation promises frame-rate independence and mentions a per-sample cap, but never says capped intervals are dropped rather than carried.
- evidence: read
- severity: low
- fix: src/types/mix.ts
- size: line
- cause: frame-rate guarantee omits permanent skipping under the cap
- confidence: sure

## Files read

src/types/channel.ts
src/types/mix.ts
src/types/trace.ts
src/types/transport.ts

<!-- done: 9 findings, files read: 4 -->
