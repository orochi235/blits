## A cancellation that seeks forward leaves the dropped mix's later bookers armed
- where: src/engine/time/transport/transport.ts:756 (unbook)
- scenario: Put two bookers with outstanding future bookings on a mix on a taped transport. Drop it at mix time 100. Have the first booker's cancellation seek to 150, before the bookings are due. The mix stays dropped, but the seek generation changes. The nested seek skips the dropped mix and the outer drop breaks out before canceling the second booker. That booker's external work can still play after its mix is gone.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek generation aborts drop cleanup even when the mix stays detached
- confidence: sure

## Replaying a recorded jump adds the skipped interval to played time
- where: src/engine/time/transport/transport.ts:658 (syncChecked)
- scenario: On a taped transport with seek set to 'jump' and a mix without maxDt, pause at mix time 100, save a paused frame, then seek to 300. The direct seek adds nothing to played. Seek back to the saved frame and sync to the recorded jump. Replay jumps straight to 300 while the pace is paused, but the sync adds 200 to the mix's played counter. A driver resolving output from the played difference sees 200 ms of playback that the clock skipped.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: played time is derived from net frame displacement across replayed jumps
- confidence: sure

## Sync accrues played time for a mix before it joined
- where: src/engine/time/transport/transport.ts:706 (played)
- scenario: Sync a taped transport to 100, join a second mix directly from the host, and sync to 200. Seek back to 0 and sync 50 ms forward with no recorded calls in that interval. The transport still answers false for has(secondMix), because it has yet to reach that mix's join. The played counter on that mix nevertheless grows by 50 ms.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/joined.ts
- size: function
- cause: elapsed time is credited from the physical member list without applying recorded join boundaries
- confidence: sure

## A nested sync from a booker clears the outer sync's wake suppression
- where: src/engine/time/transport/transport.ts:667 (syncChecked)
- scenario: A booker's take callback calls transport.sync once, guarded by a host boolean, and then cues a voice on a member. The nested sync clears the transport and member syncing flags when it returns. The cue can immediately deliver onWake while the outer sync is still in its booking stage, despite the documented rule that onWake never runs during sync.
- evidence: read
- severity: low
- fix:
- size: function
- cause: nested sync cleanup unconditionally clears the outer call's flags
- confidence: sure

## Files read

src/engine/time/transport/transport.ts

<!-- done: 4 findings, files read: 1 -->
