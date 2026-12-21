## A pull into overlapping output views disappears from retarget history
- where: src/engine/lanes/pull/pull.ts:204 (pullBatch)
- scenario: Pull two moving numeric channels into overlapping Float64Array views of one buffer for two frames, then cue a motion from 'current'. The pull takes the general path and writes both channels in row order, but the trail records neither frame. With default options and no intervening probe, the cue loses the measured velocity that the same pull into disjoint views supplies.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: overlapping output storage suppresses sample capture
- confidence: sure

## Dropping other subjects grows the paused pull trail without bound
- where: src/engine/lanes/pull/trail.ts:159 (Trail.forget)
- scenario: Pause at rate zero after pulling a fixed background subject. Continue removing distinct transient subjects from the mix, such as items managed by a separate preview, while pulling the background at the same mix time or leaving its last frame in place. Each recorded pull without an index adds every dropped subject to its strong forgotten set, even if that pull never contained the subject. An older frame stays in place throughout the pause and can retain every transient object.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unfiltered strong tombstone set
- confidence: sure

## Changing pull batches at a fixed mix time keeps every superseded batch
- where: src/engine/lanes/pull/trail.ts:79 (Trail.record)
- scenario: Hold the mix at rate zero while displaying a changing list of items. Pull the visible list and drop removed items as they leave. Every distinct list order or membership gets another snapshot, even when all its surviving subject/channel values have been overwritten by newer pulls. Each snapshot keeps a list and copied numeric buffers indefinitely while time is held. The trail only needs the latest value for each subject and channel in each retained frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: frame snapshots deduplicated by entire batch identity
- confidence: sure

## A pull can commit motion updates for rows it never reaches
- where: src/engine/lanes/pull/pull.ts:182 (pullBatch)
- scenario: On a mix without history, repeat a previously successful pull with the same subject list at the next frame. Give an early row an off-lane patch that throws this frame, and a later row a warm laned motion with a due change. The fill can commit the later row's motion because markRead authorized every identity-matched row before the first fold. When the early patch throws, the later row is never read. The fill decision in docs/decisions.md permits commits only for subjects the pull is certain to read.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/sample.ts
- size: design
- cause: speculative read marks survive an interrupted batch
- confidence: sure

## Dropped subjects stay strongly held by pull snapshots
- where: src/engine/lanes/pull/trail.ts:156 (Trail.forget)
- scenario: Pull an object subject, then advance one frame and pull it again. Drop the object and keep the mix paused while pulling other subjects. The older snapshot keeps the object in its list and also records it as forgotten when there is no index. The paused mix retains the dropped subject until the trail rotates, settles or clears, although the row can no longer contribute a sample.
- evidence: read
- severity: low
- fix:
- size: function
- cause: forgetting a row leaves its strong reference intact
- confidence: sure

## Files read

src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/trail.ts

<!-- done: 5 findings, files read: 4 -->
