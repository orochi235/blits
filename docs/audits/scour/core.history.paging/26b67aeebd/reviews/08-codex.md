## Equal Error-valued host fields make a fixed-step projection report uncertainty
- where: src/engine/history/host-equal.ts:39 (equal)
- scenario: A patch declares a host Error field in reads and uses its message when stepping. The host leaves the Error unchanged across probes. Each host snapshot clones the Error, so the identity check fails and the prototype check rejects the two copies. The history records a change every frame, and assessHostChanges in tape/doubt.ts marks a fixed-step reconstruction as stepped even though the recorded host value stayed constant.
- evidence: read
- severity: low
- size: function
- cause: cloned Error values fall through to the unsupported prototype case
- confidence: sure

## A scoped touch after a global touch can lose its historical snapshot
- where: src/engine/history/host-touches.ts:25 (touchHost)
- scenario: In one frame with input history, call touch() and then touch('a') before probing. Probe 'b' with the current host value, then change the declared host field for 'a' and probe 'a'. The first probe deletes the entire current scoped touch frame in recordHost. The second probe therefore records no scoped snapshot, and a historical reconstruction for 'a' can use the value recorded by 'b'.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: a pending global touch clears scoped entries created after it
- confidence: sure

## Prepared pages never age out during a pause without archive writes
- where: src/engine/history/paging.ts:153 (page)
- scenario: Advance until older frames are archived, set rate to 0, and prepare an old frame. Keep syncing for longer than history.ms of host time with no new calls, probes, or announcements to write to the archive. pageTransport returns with an empty batch. The prepared copy remains resident and a historical read can still use it, although the same pause with an unrelated archive write expires it. The host-time expiration exercised by paging-recovery.test.ts should apply in both cases.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: prepared-page expiration only runs on writes and replacement
- confidence: sure

## Two compacted announcements can force a load for an empty marks range
- where: src/engine/history/paging.ts:234 (pageTransport)
- scenario: Announce the same named mark several times on one mix and advance until the middle marks at host times 100 and 300 are compacted. With no announcement between them, marks(180, 220) should return an empty list. Their combined gap covers 100 through 300, so the listing throws HistoryMiss even though the requested range overlaps no compacted announcement.
- evidence: read
- severity: low
- fix: src/engine/marks/listed.ts, src/engine/history/unpage.ts
- size: design
- cause: disjoint compacted timestamps summarized as a continuous interval
- confidence: sure

## Files read

src/engine/history/host-equal.ts
src/engine/history/host-touches.ts
src/engine/history/page-records.ts
src/engine/history/paged-marks.ts
src/engine/history/paging.ts
src/engine/history/sent-pages.ts

<!-- done: 4 findings, files read: 6 -->
