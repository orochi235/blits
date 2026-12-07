## Rebuilding a score while it runs backward drops the played prefix
- where: apps/playground/src/blits/player.ts:505 (Player.replay)
- scenario: Play from 0 to 1000 ms, reverse to 600 ms, then edit the composition. Replay stops at the first forward frame above 600, discarding the reverse rate and every subsequent reverse frame. The replacement reaches 600 on the old forward rate and then plays forward instead of continuing backward.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: replay truncates a nonmonotonic operation log by mix time
- confidence: sure

## A failed pull can overwrite part of the displayed frame
- where: apps/playground/src/blits/player.ts:52 (tryPull)
- scenario: Start with a good frame, then supply a pose whose color has the wrong number of axes after valid offset, turn, and scale values. The engine writes those earlier columns before throwing from its column writer. The player catches the error but leaves a mixture of old and new values in the visible columns, where it promises to keep the last frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: displayed columns are the direct destination of a fallible write
- confidence: sure

## The player's operation log grows on every moving frame
- where: apps/playground/src/blits/player.ts:409 (Player.apply)
- scenario: Play continuously while the debug panel moves the score past its normal loop boundary. Every distinct frame is retained even after the transport history and plot windows have expired. Rebuilding walks the retained log as well as growing it without a bound.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: per-frame replay log has no retention limit for advancing clocks
- confidence: likely

## A loop can cancel a ramp set in the debug panel
- where: apps/playground/src/blits/player.ts:212 (Player.lap)
- scenario: Set a transport ramp in the debug panel and let the score wrap while it is underway. The lap writes the current instantaneous rate, then reinstates only a ramp found in the player's own operations. A panel ramp is absent there, so the score continues at a constant speed or resumes toward an obsolete target. The transport already exposes the active ramp and its time remaining.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: duplicate host-time ramp tracking ignores transport-authored changes
- confidence: sure

## A scrub during a debug hold truncates replay at a seek that has not happened
- where: apps/playground/src/blits/player.ts:466 (Player.seekBack)
- scenario: Hold the playground transport in the debug panel at 800 ms and scrub the playground to 300 ms with transport.seek selected. The hold queues the request until release, so transport.now is still 800. The player immediately cuts its operation log after 300 and records the queued seek as if it completed at 800. The next rebuild can no longer replay the missing 300–800 ms frames, although they were still the run shown at the time of the cut.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: successful return from a deferred seek is treated as a completed seek
- confidence: sure

## An invalid backward seek rebuilds and reports success
- where: apps/playground/src/blits/player.ts:199 (Player.seek)
- scenario: With the score playing at 500 ms, call seek(-1). Blits refuses the time because it predates the mix's birth. The fallback discards the whole replay prefix, rebuilds, and stays at 0, returning true. The method promises false and an unchanged playhead on a refused time.
- evidence: read
- severity: low
- fix:
- size: function
- cause: invalid targets and exhausted history share the same replay fallback
- confidence: sure

## A panel-held seek to the end triggers the playground's loop or stop on the next frame
- where: apps/playground/src/blits/follow.ts:16 (movedElsewhere)
- scenario: Leave the playground animation loop running, set the mix rate to zero, then use a debug hold to seek to the end. The first frame detects the external jump. On the next frame, the last, before, predicted, and actual times all equal the end, so following becomes false although the panel still owns the clock. The playground then attempts to loop or switches playback off while the panel is holding the end frame.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/player.ts
- size: design
- cause: numerical clock comparisons cannot distinguish an ongoing panel hold from an ordinary stationary clock
- confidence: sure

## Holding a frame replaces the advancing sync that reached it
- where: apps/playground/src/blits/player.ts:417 (Player.popHeld)
- scenario: Play normally to 500 ms and hold that frame in the debug panel for several animation frames. The first detected held frame removes the normal sync that advanced to 500 ms and replaces it with a land operation. A rebuild then rebases at the later host timestamp and seeks to 500 instead of replaying the original advancing sync. A stateful voice or a host-time event can see a seek or a held interval where playback advanced normally.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: coalescing tests the resulting mix time without checking whether the previous op advanced to it
- confidence: sure

## Files read

apps/playground/src/blits/follow.ts
apps/playground/src/blits/player.ts
apps/playground/src/blits/readBack.ts

<!-- done: 8 findings, files read: 3 -->
