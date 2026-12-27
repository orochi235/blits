## A reverse ramp can discard an announcement before its host timestamp
- where: src/engine/time/transport/announce.ts:86 (landAnnounced)
- scenario: On a bare transport without history, sync to 100, set rate to -1, ramp to 1 over 100 ms, and announce a scored mark for host time 140. Sync to 110. The current mix time is 91 and the ramp reads 76 at host time 140. The filter removes the mark even though its host timestamp is still 30 ms ahead. A host that turns the rate positive at 110 cannot recover the mark for 140.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: mix-time cutoff applied to future host timestamps
- confidence: sure

## A bare transport accumulates every clock change during sustained reverse playback
- where: src/engine/time/transport/pace.ts:291 (Pace.firstKept)
- scenario: Use a bare transport without history or announcements, sync forward to 100, set rate to -1, then keep syncing at rising host timestamps and alternate between rates -1 and -2. The first reverse clock is anchored at mix time 100. Every subsequent rate write asks thin to keep from the current, lower mix time. firstKept stops at that first reverse clock, so the log grows on every write even though no mark, booker, or history needs the superseded clocks.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: function
- cause: retention assumes increasing mix-time anchors
- confidence: sure

## Closing a ticker during wake registration leaves a listener attached
- where: src/engine/time/transport/ticker.ts:230 (ticker.add)
- scenario: A custom Ticked registers the supplied wake listener and closes the ticker from inside onWake before returning its unsubscribe. close sees no entry for that mix. add then inserts it into the closed ticker and never calls the unsubscribe, leaving the listener and mix registration attached until the caller explicitly removes it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: registration published after reentrant teardown
- confidence: sure

## A pause moves the timestamp of a mix time still at the history boundary
- where: src/engine/time/transport/pace.ts:291 (Pace.firstKept)
- scenario: Give a transport 100 ms of history. Sync at 0 and 100, set rate to 0, sync at host time 200, then resume at rate 1. Before syncing again, when(100) returns host time 100. Sync at host time 300, so the mix reads 200 and history still reaches 100. shed removes the clocks that reached and held 100, and when(100) now returns host time 200 based on the resume clock.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: inclusive cutoff drops the first arrival at the history boundary
- confidence: sure

## Past announcements accumulate while a bare clock runs backward
- where: src/engine/time/transport/announce.ts:86 (landAnnounced)
- scenario: On a bare transport without history, set rate to -1 and continue syncing at increasing host timestamps, announcing a scored mark for now after each sync. Each old mark is behind in host time but has a mix time greater than now. The at > now clause keeps every old mark indefinitely during reverse playback, and marks can still list them over past host timestamps.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: past host marks treated as future by reversed mix-time comparison
- confidence: sure

## Files read

src/engine/time/transport/announce.ts
src/engine/time/transport/doze.ts
src/engine/time/transport/pace.ts
src/engine/time/transport/ticker.ts

<!-- done: 5 findings, files read: 4 -->
