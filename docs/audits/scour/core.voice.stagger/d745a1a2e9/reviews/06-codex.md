## Unconsumed stagger reservations outlive the history window
- where: src/engine/voice/stagger/staggers.ts:277 (Staggers.prune)
- scenario: With finite history and a long-running staggered keyframe voice, call `mix.trace(from, to).of(subject, channel)` for successive transient subjects without probing them live. The trace planner reserves each delay. Even after the history window advances past all those calls, the journal retains the subject objects and their delays in a strong map. The history window should bound what the journal retains, including reservations that never become meetings.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pruning visits journal entries only
- confidence: sure

## A paused clock can retain stagger entries for frames history already discarded
- where: src/engine/voice/stagger/staggers.ts:277 (Staggers.prune)
- scenario: Sync a mix with finite history at two distinct times, pause it with `rate = 0`, and keep syncing while probing and dropping transient subjects on an unnamed staggered voice. The frame window sheds old frames from inside the paused run. Its first frame can stay at the earlier mix time, so the discarded frames' stagger entries pass both the time cutoff and the first-frame check indefinitely. The journal should release entries for frames the paused run has already discarded.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/ledger.ts, src/engine/history/frames.ts
- size: design
- cause: frame retention treated as a contiguous sequence range
- confidence: sure

## Projected revival retargets a motion run that live playback already reset
- where: src/engine/voice/stagger/strays.ts:198 (changeAhead)
- scenario: Retarget a tween away from its initial value, fade one subject out over a nonzero duration, sync past the fade, and retarget that subject again to revive it. Seek to a frame during the fade, then project past the revival. The seek restores the pre-release motion run. The projection clears the copied ramp and voice record but queues the revival against that restored run, so the tween interpolates from its old motion value. On live playback the completed fade releases the run and the tween starts afresh from its configured initial value.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/ahead.ts, src/values/motion/motions.ts
- size: design
- cause: projection omits the motion reset when a subject fade completes
- confidence: sure

## Replaying the same meeting repeatedly retains spent journal entries
- where: src/engine/voice/stagger/staggers.ts:283 (Staggers.prune)
- scenario: In a history-enabled mix, probe subject A on an unnamed staggered stateful voice, then first probe subject B at a later frame. Repeatedly seek to between the two meetings, sync back to the original B frame, and probe B. The rewind cannot restore B's stateful record from before its first probe, so each replay spends its previous entry and appends one at the same mix time with a newer sequence. The journal stays ordered. Pruning stops at A's still-retained entry, so the spent entries build up on every replay even though the set of usable answers stays the same.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ordered prune stops before interior spent entries
- confidence: sure

## A repeated drop consumes the stagger for a later meeting during replay
- where: src/engine/voice/stagger/staggers.ts:166 (Staggers.leave)
- scenario: With a history tape, probe a subject on an unnamed staggered voice, drop it, then drop it again before probing it afresh. Later, drop and probe it once more. The live redundant drop records no journal departure because the last entry is already a departure. Seek back to before the first drop and replay the same calls and probes. The redundant drop now consumes the queued answer for the upcoming probe and the marker for the later drop. The upcoming probe takes the later lifetime's delay instead of its own, which changes its pose when the callback gives different delays across lifetimes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay consumes the next departure without checking whether this drop departed
- confidence: sure

## A second rewind can leave stale stagger answers on a new branch
- where: src/engine/voice/stagger/staggers.ts:203 (Staggers.fork)
- scenario: Record the first probe of a subject on a stateful staggered voice at 100 ms and a taped host call later. Seek to 0, sync through 20 and 40 ms without probing that subject, then seek back to the newly recorded 20 ms frame. Make a host call that replaces the tape ahead, and probe the subject. Its original 100 ms answer is still marked ahead but has a smaller sequence number than the new 20 ms frame. The fork keeps the answer from the abandoned future, and the new branch uses it instead of asking for the new meeting.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: function
- cause: fork compares sequence numbers across replay passes
- confidence: sure

## A shared motion's retired subjects can no longer be dropped after its last voice leaves
- where: src/engine/voice/stagger/strays.ts:49 (unplay)
- scenario: Without history, play the same tween in two named voices for distinct subjects A and B. Probe A to create its run, retire A's voice and sync, then retire B's voice and sync. The first retirement tracks the tween under A, but the last retirement clears that lookup without releasing A's run. Calling `mix.drop(A)` then has no route to that run, and `tween.read(A, explicitTime)` still returns a value where the motion API promises undefined for a dropped subject.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: clearing the final motion index leaves orphaned subject state
- confidence: sure

## Files read
src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/staggers.ts
src/engine/voice/stagger/strays.ts

<!-- done: 7 findings, files read: 4 -->
