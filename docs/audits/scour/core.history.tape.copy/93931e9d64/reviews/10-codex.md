## Timing skips a span fit that the next sync will retry
- where: src/engine/history/tape/placed.ts:64 (placedCopies)
- scenario: A span's fit callback throws once while a child retires, leaving a surviving child's layout owed. Ask for that child's timing before the next sync, with no pin or anchor waiting to move. The placement check returns the old layout because it only looks for misplaced pins and anchors. The next sync retries the owed fit and can move the surviving child.
- evidence: read
- severity: low
- fix:
- size: function
- cause: placement preview ignores owed retirement fits
- confidence: sure

## An unread sampler that keeps state skips the known events before its first projected probe
- where: src/engine/history/tape/ahead.ts:108 (carries)
- scenario: Cue the counter sampler from the kept-state projection test, which increments setting.keep state in its sampler and has no step or weight signal. Sync to 0 without probing, announce a mark at 100, then project to 200 and probe the subject. The projection returns 1 because the voice has not yet set keeping when the event schedule is built. The documented read at the 100 stop followed by the read at 200 would return 2, as two live syncs and probes do.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: event eligibility depends on a previous probe discovering sampler state
- confidence: sure

## Archived debugger reads can apply later motion writes to earlier frames
- where: src/engine/history/tape/inspect-page.ts:25 (inspectPage)
- scenario: Play a tween with paged history and probe a frame at 100. Later queue a timed set on the tween at voice time 100 and leave it pending while advancing far enough to page the frame. Prepare 100 and inspect it while the tween and pending change are resident and the prepared rows have no stretch or release for that voice. The observer uses the original tween but gives the archived frame a fresh transport clock identity. The motion sampler treats the later set as a write from another clock and includes it by voice time. A regular historical projection excludes it by the original transport's frame sequence.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/cut.ts
- size: design
- cause: archived frame cuts use a fresh clock identity
- confidence: likely

## Files read

src/engine/history/tape/ahead.ts
src/engine/history/tape/copy.ts
src/engine/history/tape/inspect-page.ts
src/engine/history/tape/placed.ts
<!-- done: 3 findings, files read: 4 -->
