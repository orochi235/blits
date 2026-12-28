## A sleeping rate change can skip a mix's wake listener
- where: src/engine/time/transport/transport.ts:1142 (setRamp)
- scenario: Sync a transport with two idle mixes and read transport.inert so both sleep. Give the first mix an onWake listener that drops itself, give the second its own onWake listener, then set transport.rate = 2. The deferred-rate path stirs the first mix immediately. Dropping it shifts the second mix to index zero, which the live-array iterator has already passed. The second mix never hears that the shared rate changed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synchronous wake callbacks mutate the array being traversed
- confidence: sure

## An empty paused transport sleeps with same-time tape calls still due
- where: src/engine/time/transport/transport.ts:392 (inert)
- scenario: On a transport with history and a tape but no mixes, set rate to zero and sync at host time 100. Save the frame number, sync at 150, then announce a named score mark. Seek to the saved frame and sync again at the current host timestamp before the announcement is due. That sync clears woken. Inert now returns true even though replaysAt can name the later host timestamp for the announcement at the same mix time. A frame loop that sleeps on inert can leave the announcement unreplayed indefinitely.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: empty-transport sleep test omits reachable tape calls
- confidence: sure

## A seek from a reverse sync's listener is counted as played time
- where: src/engine/time/transport/transport.ts:501 (syncChecked)
- scenario: Sync a taped transport with a mix to time 100, set rate to -1, and register an onSeek listener that seeks to 300 once when the next reverse sync lands at 90. The listener runs before syncChecked measures playback. The outer sync sees now = 300 and adds 200 ms to mix.played even though its own clock movement was backward and the extra movement came from an explicit seek. A driver using the played delta emits output for the jump.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: function
- cause: playback accounting runs after callbacks can seek
- confidence: sure

## A failed backward sync can shift the next successful sync
- where: src/engine/time/transport/transport.ts:526 (cutShort)
- scenario: Sync an unpaced mix without history at 100. Stir it with a cue, then report host time 90. Make the mix's reduce callback throw once during that sync, before the move sets the mix time. The retry logic restores the previous host timestamp of 100 but leaves the automatic rebase's offset of -10. If the next accepted timestamp is 110, the mix jumps to 120 instead of 110.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: failed sync restores host timestamps without restoring their offset
- confidence: sure

## Announcing a shared score mark can leave its booker asleep
- where: src/engine/time/transport/transport.ts:370 (announce)
- scenario: Put a booker on a transport member, register the transport with ticker, and let the ticker sleep with no voices or pending marks. Announce a transport-level mark on a score the booker accepts, within its lookahead. The mark makes the booker pending if queried, but the announcement only records and settles it. No wake reaches the ticker and no sync delivers the booking.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: function
- cause: announcing a mark does not notify the sleeping transport
- confidence: sure

## A grouped rebase on a drive makes a later ordinary rebase enter the tape
- where: src/engine/time/transport/transport.ts:635 (syncAt)
- scenario: On a taped mix, start reverse playback, call rebase inside Mix.call, then sync. The drive consumes rebasing but returns before syncAt clears groupedRebase. Turn forward and sync until the drive hands control back to the live pace. Call rebase outside any group and sync after a gap. This unrelated rebase is recorded as a grouped rebase with a replay gap, so replay can discard host time even though an ordinary rebase is meant to stay off the tape.
- evidence: read
- severity: low
- fix: src/engine/time/transport/drive.ts
- size: function
- cause: drive sync consumes the rebase but leaves its grouping flag set
- confidence: sure

## A paused pace hides a recorded jump that sync can replay
- where: src/engine/time/transport/transport.ts:869 (replaysAt)
- scenario: Use a taped transport with an idle mix and seek set to jump. Pause it at mix time 100, save a numbered frame, sync to a later host time while paused, then seek to 500 to record a jump. Seek back to the saved frame and resume syncing without changing rate. As the next entry is at mix time 500 and the pace is stopped, replaysAt reports Infinity. Yet syncAt will replay that jump when its recorded departure host time arrives. A ticker can sleep before reaching that departure, leaving the old future stuck.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay scheduling tests a jump's destination against the continuous pace
- confidence: sure

## Files read

src/engine/time/transport/transport.ts

<!-- done: 7 findings, files read: 1 -->
