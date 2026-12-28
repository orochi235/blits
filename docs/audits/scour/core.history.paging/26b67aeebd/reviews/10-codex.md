## Scoped touches accumulate indefinitely when a synced mix is left unprobed
- where: src/engine/history/host-touches.ts:45 (touchHost)
- scenario: With `history.inputs` enabled, a frame loop syncs a mix and calls `touch('player')` as its input changes, while its view is hidden and stops probing. Every frame adds a dirty entry to `hostTouches`. The only expiry call is in `recordHost`, which runs on a probe. The map keeps growing after those frames leave history, even though a touch that nobody probed has no snapshot to preserve.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: expiry depends on probes
- confidence: sure

## Compacting announcements keeps an unbounded in-memory copy of their index
- where: src/engine/history/paging.ts:180 (noteGone)
- scenario: A long-running transport announces a beat with the same name every second, using a history store that discards records past its retention window. Once the interior beats are compacted, the pager still retains an object with the host time, mix time, frame and order for each archived beat. Advancing the clock and bounding the store never retire these entries, so memory grows with session length even for one name and one mix.
- evidence: read
- severity: medium
- fix: src/engine/marks/listed.ts, src/types/history.ts
- size: design
- cause: archive gap index has no retention boundary
- confidence: sure

## Paging can discard the next beat a waiting voice can actually hear
- where: src/engine/history/paging.ts:229 (pageTransport)
- scenario: Use the waiting-grid setup in `test/engine/history/paging.test.ts`, where a voice waiting on the next beat from mix time 200 should choose the middle beat at 250 from 190, 250 and 350. Put the setup on a shared transport and have a second mix announce a matching beat at 230, then drop that mix before the sync at 380. Normal anchor resolution ignores the dropped mix, but the paging pass uses `nextPicks`, which selects 230 without checking that its mix is still present. The end-mark index keeps 190 and 350, so the still-needed beat at 250 can be compacted before the voice starts at the grid boundary.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: function
- cause: paging and anchor resolution use different visibility rules
- confidence: likely

## An unchanged ImageData input looks like a host change on each snapshot
- where: src/engine/history/host-equal.ts:64 (equal)
- scenario: A browser patch declares a host field containing an ImageData mask and uses it in fixed steps. Successive probes of the same unchanged mask produce distinct structured clones. The comparator handles buffer views but falls through to false for ImageData, so each probe frame adds a change to the host log. A projection assessing steps across those snapshots reports the input as changed and the sample as stepped even when the pixels and metadata stayed identical.
- evidence: read
- severity: low
- size: function
- cause: missing value comparison for ImageData
- confidence: sure

## Preparing with a minimal store can hide scoped host changes between checkpoints
- where: src/engine/history/paging.ts:315 (prepare)
- scenario: A fixed-step patch sums a host field. Between its last checkpoint and the target frame, the host probes a baseline subject first, then uses scoped touches to make the player read 1 for one step and 0 again in a later frame. The mix-wide value stays 0. Once the frames page out, a store implementing the documented minimum returns only the latest scoped row at or before the target for that player. Preparing at the target loses the intermediate value of 1, so projection can reconstruct the wrong sum and call it exact. With the same history held in memory, the intermediate scoped snapshot makes assessment report stepped.
- evidence: read
- severity: medium
- fix: src/types/history.ts, src/engine/history/host-touches.ts
- size: design
- cause: store load window omits inputs needed after the checkpoint
- confidence: likely

## Files read

src/engine/history/host-equal.ts
src/engine/history/host-touches.ts
src/engine/history/page-records.ts
src/engine/history/paged-marks.ts
src/engine/history/paging.ts
src/engine/history/sent-pages.ts
src/engine/history/then.ts

<!-- done: 5 findings, files read: 7 -->
