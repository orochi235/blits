## Marks disappear when a ramp brings the clock back into the plot window
- where: packages/panel/src/marks.ts:20 (marksOf)
- scenario: With seekable history and an active voice, sync at mix time 0 with rate 1, ramp to -1 over 160 seconds, and announce a mark at host time 140 seconds. The mark lands at mix time 17.5 seconds, inside the 30-second lookahead. The host query stops at the first crossing of mix time 30 seconds, at host time 40 seconds, and never sees the mark on the return leg.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: first crossing used as the end of a nonmonotonic search
- confidence: sure

## A paged-out mark clears every live mark in the plot window
- where: packages/panel/src/marks.ts:50 (marksOf)
- scenario: Use a history store with a short in-memory window, announce an early and a recent mark, then open the panel while both are within its 10-second window and the early mark has been paged out without a prepared slice. Watched reach includes the store, so the single marks query throws HistoryMiss for the early mark and the panel also loses the recent mark, which a query restricted to resident history could show.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: one unavailable interval aborts the whole mark query
- confidence: sure

## A viewer identifier is accepted on a seek that cannot acknowledge that viewer
- where: packages/panel/src/protocol.ts:118 (Command)
- scenario: A client using the exported Source sends a seek with viewer "plot" and no sequence number. This typechecks, but the agent returns seekAck: null even when the held clock moves. The command type should require a sequence whenever the viewer field is present, while preserving unnumbered seeks and older numbered seeks.
- evidence: read
- severity: low
- fix:
- size: design
- cause: dependent acknowledgment fields modeled as independently optional
- confidence: sure

## One throwing wire subscriber can leave other subscribers permanently stale
- where: packages/panel/src/wire.ts:71 (wireSource)
- scenario: Register two listeners on a wire source with a mix picked. On a circles-on event the first listener sends hold-on over the synchronous wire used in the panel tests, then throws. The second listener receives neither update because the exception aborts the broadcast and the finally block discards the queued hold reading. Its UI still shows a free clock and circles off.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: callback exception abandons the entire delivery queue
- confidence: sure

## Object subject IDs survive pruning as long as the app keeps the objects
- where: packages/panel/src/ids.ts:32 (Ids.prune)
- scenario: An app keeps its model objects in a cache and cycles subsets through a watched mix. After a subset leaves and the agent prunes its IDs, the reverse table still contains every previously seen object that the app retains. Those stale IDs still pass has(), unlike IDs for departed string subjects, and their WeakRef entries accumulate independently of how many subjects the panel lists.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pruning applies the membership predicate only to primitive subjects
- confidence: sure

## A one-element array channel changes plot keys depending on how the host reads it
- where: packages/panel/src/pose.ts:117 (pulledPose)
- scenario: Give a custom Channel<number[]> a one-element rest such as [0] and a non-vec kind. The documented pull API accepts a Float64Array destination for the channel, but the panel interprets its width-one row as a scalar. A host probe of the same channel plots value[0], whereas a pull plots value, splitting one channel across two series.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/watch.ts
- size: design
- cause: array shape inferred from the kind label
- confidence: sure

## Historical samples are plotted at request times instead of their grid times
- where: packages/panel/src/samples.ts:51 (backfill)
- scenario: Pick a subject after a mix with a 250 ms grid has been running. Backfill asks for poses every 100 ms. The historical projection rounds those requests to the mix grid, but backfill labels each result with the unrounded request time. A pose from the 250 ms boundary can first appear at 300 ms and be duplicated at 400 ms, although watched live frames date that pose at 250 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: requested time used as sampled time
- confidence: sure

## Files read

packages/panel/src/ids.ts
packages/panel/src/index.ts
packages/panel/src/marks.ts
packages/panel/src/mount.tsx
packages/panel/src/pose.ts
packages/panel/src/protocol.ts
packages/panel/src/samples.ts
packages/panel/src/store.ts
packages/panel/src/styles.ts
packages/panel/src/wire.ts

<!-- done: 7 findings, files read: 10 -->
