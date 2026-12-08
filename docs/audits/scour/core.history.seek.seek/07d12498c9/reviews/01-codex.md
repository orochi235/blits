## Repeated owner seeks accumulate expired leap records while the transport is paused
- where: src/engine/history/seek/leaps.ts:17 (leap)
- scenario: Give a mix in-memory history with no store, hold its rate at zero, and repeatedly seek a long-lived owner forward once per host frame → each seek appends a record and may retain its pending children forever, even as the history window expires the frames those records belong to. Expired leap records should be released with their frames.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: leap retention uses mix time alone
- confidence: sure

## Seeking back to an earlier paused frame restores a subject snapshot from a later frame
- where: src/engine/history/seek/seek.ts:73 (restore)
- scenario: At rate zero, sync a frame without probing a stateful voice's subject, then sync another frame at the same mix time and probe the subject for the first time. Seek to the first frame by number → restore accepts the second frame's snapshot because its time equals the target time, reusing the future subject state and its initialization answers. The subject should be met afresh.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: snapshot selection ignores frame sequence
- confidence: sure

## A seek back leaves events emitted by discarded frames in the drain queue
- where: src/engine/history/seek/seek.ts:541 (back)
- scenario: Sync to 100 without probing an already cued stepping patch, then sync to 200 and probe it for the first time. Let a catch-up step stamped at or before 100 send an event. Seek back to the frame at 100 before draining → the event survives the timestamp filter and is returned by drain, even though its sending frame was discarded. Its emission frame should decide whether it survives.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: design
- cause: queue truncation uses event timestamp instead of emission frame
- confidence: sure

## A throwing frame move leaves a forward seek partially applied
- where: src/engine/history/seek/seek.ts:373 (seekTo)
- scenario: Attach two mixes to one taped transport and arrange for a custom span fit in the second mix to throw when a forward seek reaches a waiting child. Seek ahead with no calls to replay → the frame is recorded, the first mix moves, and the second can throw partway through its move. The seek returns an error with the new time and partial changes still in place. A failed seek should restore the preceding frame, as it does for an error during replay.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: final frame tick and move are outside the rollback guard
- confidence: sure

## A failed seek after replaying a jump leaves extra host time for the next sync
- where: src/engine/history/seek/seek.ts:359 (seekTo)
- scenario: Record a jump and a subsequent move where a custom span fit can throw, seek back, then seek ahead across both after setting that fit to throw. The replay increments lag at the jump, then throws before seekTo clears it. Rollback leaves lag set, so the next regular sync includes a held step for a jump from the failed replay.
- evidence: read
- severity: low
- fix:
- size: line
- cause: rollback omits replay lag
- confidence: likely

## Seeking an earlier frame at the same host time restores a later rate
- where: src/engine/history/seek/seek.ts:449 (backTo)
- scenario: Sync at host time 0, set the rate to 2, and save the frame number. Sync at 0 again, set the rate to 3, then advance. Seek to the saved frame → the tape backs up over the rate-3 write, but the pace still reads 3 because the cut uses host time alone and the later change replaced the earlier entry at that host time. The saved frame should read rate 2.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/pace.ts
- size: function
- cause: pace history merges and cuts by host time instead of frame
- confidence: sure

## Seeking the current frame in jump mode branches away from calls still ahead
- where: src/engine/history/seek/seek.ts:343 (seekTo)
- scenario: Use a taped transport with seek mode set to jump, record a later cue, and seek back to an earlier frame. Then seek by number to the current frame → the current-frame path hides the next tape stamp and enters the end-of-tape jump branch, recording a new jump at the current time. The resulting branch displaces the later cue from the active run. Seeking the current frame should preserve the recorded calls ahead.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: current-frame path applies forward jump logic with no next stamp
- confidence: sure

## Rewinding to the frame created by a rewind loses a pending owner leap
- where: src/engine/history/seek/leaps.ts:37 (leapBack)
- scenario: Seek a backward-running fitted span forward across a waiting child, sync to settle the leap, and seek back by frame to just after the span seek. This restores the leap and creates a new frame at the same mix time without moving the mix. Save that new frame, sync to settle the leap, then seek back to the saved frame → the leap exists under the original frame number only. The child can restore as live from the owner's sought clock even though it was still waiting at the saved frame.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: a rewind-created frame does not carry the restored leap forward
- confidence: likely

## Files read

src/engine/history/seek/leaps.ts
src/engine/history/seek/seek.ts

<!-- done: 8 findings, files read: 2 -->
