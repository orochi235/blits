## Host history skips fields whose names appear on Object.prototype
- where: src/engine/history/history.ts:264 (recordHost)
- scenario: A patch declares `reads: ['constructor']` and its host has an own `constructor` data field. Change that field after recording a frame and project back. The snapshot omitted the field, so the projection sees the current host value through its prototype instead of the recorded one.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inherited-property check on the snapshot accumulator
- confidence: sure

## Input history overwrites values from earlier frames at a paused mix time
- where: src/engine/history/history.ts:288 (recordInput)
- scenario: While rate is zero, probe an input-backed weight as 0.25 in one frame and 0.75 in the next. Project back by the first frame number. Recording replaced its sample and sequence with the second frame's, so the old frame cannot replay 0.25.
- evidence: read
- severity: medium
- fix: src/engine/fold/weigh.ts, src/engine/history/seek/seek.ts, src/engine/history/tape/project.ts
- size: design
- cause: input changes identified and looked up by mix time alone
- confidence: sure

## Paging discards marks that still match a name-and-tag anchor
- where: src/engine/history/paging.ts:195 (endMarks)
- scenario: Announce five marks in timestamp order with names and tags `fill/chorus`, `beat/intro`, `beat/chorus`, `beat/bridge`, and `fill/chorus`. Let all five age out in one paging pass. The third mark is interior to both individual filters and gets discarded, so a later anchor querying both name `beat` and tag `chorus` loses its only match.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoint summaries omit combined name and tag filters
- confidence: sure

## A load racing with sync can leave a gap in prepared history
- where: src/engine/history/paging.ts:207 (prepare)
- scenario: A store captures the requested records when load begins and delivers them asynchronously. Sync far enough to page more frames before delivery. The paging code has no loaded cache to append to yet, and prepare then installs the old snapshot, so a projection into the newly paged interval can select an older frame or miss it entirely.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: design
- cause: asynchronous load uncoordinated with paging
- confidence: sure

## Historical motion sampling ignores a queued backdated change
- where: src/engine/history/then.ts:44 (sampleThen)
- scenario: A run already has a stretch starting at voice time 100. Queue a change at 80, then read a historical frame whose cut includes that change and whose voice time is beyond 100, while the change is still pending. Sampling starts from the 100 stretch and skips the change at 80, whereas live motion sampling inserts the earlier change and rebuilds the later stretch from it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending changes before the selected stretch are skipped
- confidence: sure

## Changed Date-valued host fields can keep their first recorded value
- where: src/engine/history/history.ts:56 (equal)
- scenario: Give a patch a declared host field containing a Date and return its epoch time. Replace the Date with a different date between synced, probed frames. The copied dates both have zero enumerable keys, so recordHost suppresses the second sample and projecting that frame sees the old epoch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: enumerable-key equality ignores structured-clone data in internal slots
- confidence: sure

## Paused control and host histories grow after their numbered frames have expired
- where: src/engine/history/history.ts:112 (past)
- scenario: Leave a mix paused with history and update a handle's weight, or change a declared input-recorded host field, once per synced and probed frame. The frame buffer ages out old numbered frames by host time. The corresponding logs still grow with every change, since every entry stays at the same mix time and the mix-time cutoff never reaches it.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts
- size: design
- cause: log eviction follows mix time alone while paused frame eviction follows host time
- confidence: sure

## Paging controls loses the version an archived frame actually showed
- where: src/engine/history/paging.ts:101 (pageOut)
- scenario: Change a handle's weight before a frame's first probe, probe, then change the weight again in that same frame. Advance until both controls entries page in one batch and the frame is archived. Project its exact mix time after prepare. Paging retained only the late controls entry, which the strict cut excludes, so the projection uses older controls instead of the early entry the probe saw.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts, src/engine/history/unpage.ts
- size: design
- cause: per-frame deduplication drops the early controls version
- confidence: sure

## A failed history store write can permanently discard past frames
- where: src/engine/history/paging.ts:135 (pageTransport)
- scenario: Supply a store whose synchronous page method throws on a write failure before persisting. When sync ages old frames out, their in-memory head advances before the store is called. Once the store recovers, later syncs cannot page those frames again and prepare cannot restore them.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts, src/engine/time/transport/pace.ts
- size: design
- cause: memory is pruned before paging succeeds
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/paging.ts
src/engine/history/sorted.ts
src/engine/history/then.ts

<!-- done: 9 findings, files read: 5 -->
