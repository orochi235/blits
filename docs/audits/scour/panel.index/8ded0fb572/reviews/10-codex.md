## A later host pull cannot replace an earlier probe in the same frame
- where: packages/panel/src/samples.ts:16 (sampleOf)
- scenario: A host with the panel watching probes a subject, updates a patch input and pulls the resulting updated channel in the same frame. The trace retains both reads. The panel plots the probe value even though the host used the newer pull value. Reversing the two reads gives the same selection.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts, src/engine/mix/debug/frame.ts
- size: design
- cause: separate read lists with fixed probe priority
- confidence: sure

## A throwing wire subscriber drops updates for healthy subscribers
- where: packages/panel/src/wire.ts:71 (wireSource)
- scenario: Two subscribers watch the same wire source. During a circles-on event the first subscriber sends circles-off synchronously and then throws. The second misses both events because delivery aborts before reaching it and the finally block discards the queued reply. With the in-memory wire used by the panel tests, the page has already handled circles-off.
- evidence: read
- severity: medium
- size: function
- cause: listener exceptions abort the entire delivery queue
- confidence: sure


## A role-only host probe replaces the mixed pose in the plot
- where: packages/panel/src/samples.ts:16 (sampleOf)
- scenario: With the same two roles used in test/engine/mix/debug/tap.test.ts, select the subject, probe the full mix for rendering, then probe just the arm role for inspection. The panel uses the last probe as the full pose, so the subject plots lose the leg contribution while the voice list still describes the whole mix.
- evidence: read
- severity: medium
- fix: src/types/watch.ts, src/engine/mix/debug/tap.ts, src/engine/mix/debug/frame.ts
- size: design
- cause: recorded probes carry no role scope
- confidence: sure

## Aliased pull columns give different channels the same plotted value
- where: packages/panel/src/pose.ts:114 (pulledPose)
- scenario: Use the supported aliased pull from test/engine/lanes/pull/history.test.ts with x and y targeting the same one-element buffer and carrying different values. The y write wins in the caller's buffer. The watcher copies that final buffer for both columns, and the panel plots y under x as well, although the engine's pull trail preserves each original value.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/pull.ts, src/engine/mix/debug/tap.ts
- size: design
- cause: watched columns captured after alias overwrite
- confidence: sure

## A viewer-tagged seek can omit the sequence needed for its acknowledgment
- where: packages/panel/src/protocol.ts:118 (Command)
- scenario: A typed panel caller sends a seek with its viewer identity and no sequence, using the two fields described for recognizing a reply. The agent performs the seek but sends a null seekAck, leaving that caller unable to match the result to its viewer. The command type can require a sequence whenever a viewer is supplied while retaining untagged seeks.
- evidence: read
- severity: low
- size: design
- cause: independent optional fields for a paired acknowledgment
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

<!-- done: 5 findings, files read: 10 -->
