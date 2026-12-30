## A held mix strands dead subject groups after its gone voices expire
- where: src/engine/voice/gone/gone.ts:184 (expireGone)
- scenario: Play a short voice naming at least 1024 object subjects with history enabled, let it finish during a held clock, and continue syncing at rate 0 until its last frame ages out. The held path calls forgetHeld and expires the voice, queuing the empty group in Filed.dead, but only moveTo runs the sweep. Once the mix has no gone voices or leavings, held syncs also stop calling forgetHeld. The retained mix's gone index can keep the entire named subject list indefinitely after history no longer reaches the voice. Held syncs should drain the queued sweep work even after the last gone voice has expired.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/transport/transport.ts
- size: function
- cause: held expiration queues index cleanup without scheduling a sweep
- confidence: sure

## Paused expiration removes voices still needed by earlier mix times
- where: src/engine/voice/gone/gone.ts:134 (expireGone)
- scenario: With a 100 ms in-memory history and a tape, play a voice through mix time 90, then let it reach its end at 100 and hold the clock at 100. Keep syncing long enough to trim the first frames of the pause. The voice's reachedTo is 100 and doneSeq precedes the first retained frame at 100, so expiry releases it. A seek to the retained frame at 90 restores from cued and gone, where the voice is now missing, although it was still playing at 90. Expiration needs to account for the earlier retained frames in which the voice was live.
- evidence: read
- severity: high
- size: function
- cause: the first retained frame at the paused time is treated as the start of reachable history
- confidence: sure

## A gridded mix can expire a voice while frames that showed it remain seekable
- where: src/engine/voice/gone/gone.ts:134 (expireGone)
- scenario: Use a 100 ms grid and 65 ms of in-memory history with a tape. Keep a voice live through the transport frame at 140, fade it out immediately at 150, and sync at 151 and 200. The fade and retirement are stamped at the grid's sample time of 100. At 200 the transport's history cutoff is 135, so expiration removes the voice even though the frame at 140 still showed it and remains seekable. The time-based cutoff needs to compare the departure and the history window on the same clock.
- evidence: read
- severity: medium
- size: function
- cause: sampled departure time compared with an unrounded transport history boundary
- confidence: sure

## Off-grid pauses prevent pageable voices from leaving memory
- where: src/engine/voice/gone/gone.ts:132 (expireGone)
- scenario: Give a mix a 20 ms grid and a history store, then stop its transport clock at 55. Keep syncing and cue and cut short described voices during the pause, as a host can do at rate 0. Their departures are stamped at sample time 40. The normal paging cutoff remains below 40, and the paused cutoff asks for the first frame at 40 instead of the retained pause frames at 55. As the pause frames age out, the voices that existed only in them never page, so repeating the sequence grows the gone list. Frame-based expiry needs to follow the transport's held frames and the voice's lifetime by frame number.
- evidence: read
- severity: medium
- size: function
- cause: exact frame lookup uses the rounded sample time
- confidence: sure

## Files read

src/engine/voice/gone/filed.ts
src/engine/voice/gone/gone.ts

<!-- done: 4 findings, files read: 2 -->
