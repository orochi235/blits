## A mix added by a seek's wake listener hears a seek it never took
- where: src/engine/history/tape/onseek.ts:46 (told)
- scenario: Put A on a taped transport, sync several frames, and give A an onWake listener that joins B and subscribes to B.onSeek. Seek the transport back. The seek restores A and delivers its queued wake before calling told. The listener joins B after the seek landed, but told enumerates the new membership and delivers the old seek to B. A mix should receive the notification only if it participated in that seek.
- evidence: read
- severity: low
- fix: src/engine/history/seek/entry.ts
- size: function
- cause: seek recipients captured after wake callbacks
- confidence: sure

## An unread projection can take stagger answers from a branch picked after it was made
- where: src/engine/history/tape/stagger-branches.ts:258 (branchAhead)
- scenario: Use the two saved stagger branches from test/engine/voice/stagger-seek.test.ts, with different answers for the subject b, and return to their fork. While the selected branch owns the live journals, create a projection beyond both drops without probing b. Switch to the other branch and probe a fresh subject other than b to settle that branch's journals, without syncing or cueing. Now probe b on the original projection. Its branch descriptor was left undefined because the original branch owned the live journals at creation. Its deferred read asks the journal that now belongs to the other branch, so it can take that branch's delay for b. It should read the branch whose calls it projected.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts, src/engine/history/tape/project.ts
- size: design
- cause: projections implicitly bind to a mutable journal owner
- confidence: sure

## Forking while a replayed fade waits can change its wake time on the saved branch
- where: src/engine/history/tape/tape.ts:148 (record)
- scenario: Read a mix with a frozen voice as inert, fade that voice over 200 ms, then wake it with a sync after a long gap. Make another taped call after the wake. Seek to after the fade call and before the wake, so the fade is still waiting, and cue an unrelated voice to branch. The recording path calls cutWakes, which overwrites the shared Woke.at also captured by the original fade's tape operation. Seek to before the fade, pick the saved branch at the fork and replay it. The saved fade can use the new branch's earlier wake time instead of the sync that woke it originally.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts
- size: design
- cause: branch cut mutates the saved operation's wake object
- confidence: likely

## A late call on one mix can make another mix retire a resting voice in an unread frame
- where: src/engine/history/tape/tape.ts:328 (readStops)
- scenario: Adapt the two paused mixes in test/engine/history/tape/project.test.ts. Cue both resting fades after the read of the preceding frame. In the next held frame make the early zero-output cue on B, then probe A and seek A's handle. Leave B unread. In a later held frame seek B's handle to its nonzero position before reading B, then resume and compare a projection from before the paused frames to live playback. The stop before A's late seek includes B because its early cue is already past. The projection treats the stop as a frame B read, so B can retire the resting subject before its handle is sought. Live B never read that resting pose and the subject can still contribute after its seek.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/ahead.ts
- size: function
- cause: early-only slots treated as evidence of a recorded read
- confidence: likely

## A tape that evicts several entries on a write can lose the first surviving call's replay stamp
- where: src/engine/history/tape/tape.ts:211 (record)
- scenario: Use the documented TapeMaker interface for a timestamp-only bounded tape that batches eviction. With calls at 100, 200, 300 and 400, let insertion at 500 remove the oldest two, leaving 300 as the first entry. record saved only the stamp at index 1, for 200, and passes it to prune. The stamp for 300 is keyed by predecessor 200 and is never re-keyed to the new head. Seek back and replay across 300. The lookup with no predecessor falls back to the pre-first-sync stamp, so the call runs at the wrong frame or is skipped by a time query.
- evidence: read
- severity: low
- fix: src/engine/time/transport/stamps.ts
- size: function
- cause: eviction repair assumes exactly one old entry was removed
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/stagger-branches.ts
src/engine/history/tape/tape.ts

<!-- done: 5 findings, files read: 3 -->
