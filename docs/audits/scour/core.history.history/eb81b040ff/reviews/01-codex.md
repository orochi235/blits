## Declared host fields that shadow Object.prototype are missing from history
- where: src/engine/history/history.ts:264 (recordHost)
- scenario: A patch declares `reads: ['constructor']` and reads an own host field with that name. After the host changes it, projecting back reads the current value through the historical host's prototype because the snapshot skipped the field. It should read the recorded value.
- evidence: read
- severity: low
- fix: src/engine/history/history.ts
- size: line
- cause: prototype-sensitive field deduplication
- confidence: sure

## Preparing history can lose records paged while the store read is pending
- where: src/engine/history/paging.ts:207 (prepare)
- scenario: A store snapshots its result when load starts and delivers it asynchronously. A running mix advances and pages the oldest remaining frames before that promise resolves. Those frames are absent from both the result and memory. A later seek to a frame in this gap can land on an older frame even after prepare succeeded. Paging should preserve the new records for the pending read.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: design
- cause: paging buffer installed only after the await
- confidence: sure

## Paging marks can discard the only announcement matching a name and tag together
- where: src/engine/history/paging.ts:196 (endMarks)
- scenario: Announce `beat` tagged `other` and `fill` tagged `accent` both before and after a single `beat` tagged `accent`. Once they all age out of memory, a new anchor querying both `name: 'beat'` and `tag: 'accent'` cannot find the middle announcement. The combined query should still resolve to that mark.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: function
- cause: compaction retains endpoints for individual filters only
- confidence: sure

## Distinct paused frames overwrite one another's recorded input
- where: src/engine/history/history.ts:288 (recordInput)
- scenario: With input recording enabled, pause the mix at rate 0, probe a subject with input weight 0.2, then sync again and probe it with weight 0.8. Both frame numbers are still held, but the input entry for the first was overwritten. Projecting that frame by number uses 0.8 where the frame showed 0.2.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/history/tape/project.ts, src/engine/fold/weigh.ts, src/engine/history/seek/seek.ts
- size: design
- cause: input history coalesces and looks up by mix time across frame boundaries
- confidence: sure

## Host history suppresses changes to Date values
- where: src/engine/history/history.ts:55 (equal)
- scenario: A patch declares a host field containing a Date and reads its timestamp. Replace the Date between two probed frames. Cloning preserves each timestamp, but the equality check sees two objects with no enumerable keys and discards the second snapshot. After advancing again, projecting the second frame reads the first timestamp.
- evidence: read
- severity: low
- fix: src/engine/history/history.ts
- size: function
- cause: equality compares enumerable keys without comparing native object values
- confidence: sure

## A long pause retains host snapshots after their frames expire
- where: src/engine/history/history.ts:272 (recordHost)
- scenario: With history inputs enabled and rate 0, keep syncing and probing a patch that reads a changing host field. The transport eventually removes old paused frame numbers by host time, but the host log keeps one snapshot for each changed frame because its pruning threshold stays below their shared mix time. Memory keeps growing with the length of the pause.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: host history expiration ignores frame retention
- confidence: sure

## A historical motion read can keep a backdated set made after its frame
- where: src/engine/history/then.ts:30 (sampleThen)
- scenario: Start a tween at voice time 0 and probe a frame at voice time 60. In a later frame, set its subject at voice times -50 and 80, then probe so both changes commit. Project the frame at 60. The set at 80 triggers a rebuild, but the set at -50 is the first stretch and survives unconditionally. The projection should show the original tween.
- evidence: read
- severity: medium
- fix: src/engine/history/then.ts
- size: function
- cause: unconditional reuse of the earliest stretch
- confidence: sure

## A historical motion read silently skips pending backdated changes
- where: src/engine/history/then.ts:44 (sampleThen)
- scenario: A tween already has a retarget stretch starting at voice time 200. Queue a set at voice time 100 and keep it pending by syncing without probing that subject. After advancing another frame, project the intervening frame at voice time 300. The historical sampler starts from the 200 stretch and skips the pending set, while a probe at that frame would have inserted the set and rebuilt the retarget from it.
- evidence: read
- severity: medium
- fix: src/engine/history/then.ts
- size: function
- cause: historical sampler omits the chain rebuild used by the live sampler
- confidence: sure

## A paged paused frame cannot be prepared at the exact memory boundary
- where: src/engine/history/paging.ts:206 (prepare)
- scenario: With a 100 ms window and a store, sync several distinct frames while paused at mix time 100, then resume and sync at mix time 200. Frame shedding pages the earlier frames at time 100 and retains the last one. Preparing time 100 returns immediately because the floor is 100, so a numbered read of one of the earlier frames still fails despite it being in the store.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts, src/engine/history/unpage.ts
- size: function
- cause: mix-time coverage assumes all frame numbers at the floor are in memory
- confidence: sure

## A later backdated announcement can erase an anchor's historical answer
- where: src/engine/history/paging.ts:151 (pageTransport)
- scenario: A score announces two instances of the same mark at times 10 and 20. Announce a third at time 30, backdated from a later frame. Once all three mark times leave memory, paging keeps the announcements at 10 and 30 and discards 20. Seek to a still-held frame just before the third announcement and cue a voice anchored to the last instance. The seek filters out the third announcement and the new anchor resolves to 10 instead of 20.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: design
- cause: endpoint compaction ignores the announcement frame used by historical queries
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/paging.ts
src/engine/history/sorted.ts
src/engine/history/then.ts

<!-- done: 10 findings, files read: 5 -->
