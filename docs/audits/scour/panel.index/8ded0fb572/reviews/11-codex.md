## A second wire subscriber starts with an empty plot
- where: packages/panel/src/wire.ts:86 (wireSource)
- scenario: Open a second panel on the same Source after the first has picked a subject and received its history backfill. The second subscriber receives the pick and other metadata but no samples, since the cache excludes every samples event and the second subscription sends no hello. It misses the entire backfill and can remain empty indefinitely while the mix is held.
- evidence: read
- severity: medium
- size: design
- cause: state replay excludes sample history
- confidence: sure

## A throwing wire subscriber prevents healthy subscribers from receiving the same update
- where: packages/panel/src/wire.ts:69 (wireSource)
- scenario: Two subscribers are attached and the first throws while processing a hold update. Delivery exits before the second receives it. If the first callback synchronously caused another incoming event before throwing, the finally block also discards that queued delivery. The healthy subscriber can display stale state after the clock has stopped.
- evidence: read
- severity: medium
- size: function
- cause: one callback exception aborts the delivery queue
- confidence: sure

## A role-only probe can replace the whole pose in the panel
- where: packages/panel/src/samples.ts:16 (sampleOf)
- scenario: A host probes a body to draw it, then uses the documented `probe(body, out, { role: 'physics' })` to read the physics role for hand-back in the same frame. The watcher records both without their options, and the panel plots the final role-only pose alongside weights for the whole mix. A channel with an additional visual voice therefore displays the wrong value.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts, src/types/watch.ts
- size: design
- cause: watched probes lose their role filter
- confidence: sure

## History backfill timestamps gridded poses differently from live samples
- where: packages/panel/src/samples.ts:51 (backfill)
- scenario: Pick a subject on a mix with a 250 ms grid and history starting at zero. The backfill can put the pose sampled at 250 ms at both 300 and 400 ms because the historical projection snaps the read but the sample uses the requested time. Live samples label that same grid cell at 250 ms and replace repeats. Picking the subject again therefore changes where transitions appear in its plot.
- evidence: read
- severity: medium
- fix: src/types/watch.ts, src/engine/mix/debug/watch.ts
- size: design
- cause: projection sampling time is discarded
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

<!-- done: 4 findings, files read: 10 -->
