## Restored paused holds stop aging out while the mix stays paused
- where: packages/rapier/src/frames.ts:84 (FrameLog.restore)
- scenario: Run a history-backed physics mix at rate zero while an authored pose changes, so old hold records page out at one mix time. Prepare that paused stretch and resume syncing at rate zero. Restored holds get a host time of negative infinity and forgetPaused skips them on every subsequent sync. Preparing successively longer paused stretches can put the whole stretch back in memory indefinitely, past the host-time retention window.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts
- size: design
- cause: paged holds omit the host timestamp used for aging
- confidence: sure

## Finished authored voices stay strongly retained after paging
- where: packages/rapier/src/holds.ts:97 (Authored.hold)
- scenario: Repeatedly cue short authored pose voices on a persistent body with a history store, including when the host bounds its tape and store. Every finished handle outside the memory window moves into parked, which retains it and its body until close unless a seek revives it. A long-running mix that never seeks back accumulates handles even after they are no longer reachable through history.
- evidence: read
- severity: medium
- size: design
- cause: parked handles have no eviction when their history is dropped
- confidence: sure

## Hold records on superseded futures remain in memory after a branch cut
- where: packages/rapier/src/frames.ts:159 (FrameLog.cutAfter)
- scenario: With history enabled, repeatedly seek to the same earlier frame, play a short future, and make a new host call after the next seek to replace that future. Each run writes holds at fresh transport sequence numbers. Cutting or stashing the old future removes its frames from list but leaves those sequence entries in bySeq. If playback stays within the history window around the fork, forgetHolds never reaches them, and forgetPaused cannot age out entries at the other mix times. Even with no store, the hold index grows with each repeat.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts
- size: design
- cause: hold history is outside frame branch and cut bookkeeping
- confidence: sure

## A tape without stable IDs or branch notifications can replay the wrong branch's inputs
- where: packages/rapier/src/tape.ts:72 (madeSince)
- scenario: Use a conforming Tape adapter exposing only the declared interface, with two one-call alternatives stamped at the same host time as in frames.test.ts. After seeking back to the fork, choose the alternate and sync past its only call before physics reconciles. The new stand has no next branch, and the played timestamp equals was.next, so madeSince reports ordinary redo without a branch change. Physics keeps the former branch's logged pushes and goals instead of restoring the chosen branch's.
- evidence: read
- severity: medium
- fix: src/types/history.ts, packages/rapier/src/physics.ts
- size: design
- cause: timestamps cannot identify which equal-time call played
- confidence: sure

## Files read

packages/rapier/src/channels.ts
packages/rapier/src/frames.ts
packages/rapier/src/holds.ts
packages/rapier/src/index.ts
packages/rapier/src/store.ts
packages/rapier/src/tape.ts

<!-- done: 4 findings, files read: 6 -->
