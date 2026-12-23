## The booker overstates the retiming guarantee for unplayed items behind host time
- where: src/types/place.ts:225 (BookOptions.take)
- scenario: Schedule a future mark against an audio clock, then let the audio clock lag while host time passes the mark. A smoothed outside-time shift of more than 1 ms and at most 50 ms leaves the original booking queued when the mark itself stays put. Book.retake implements the decision in docs/decisions.md to leave these passed bookings queued through jitter. The take documentation omits that exception and promises the cancellation callback at the 1 ms threshold.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: documented retiming threshold omits passed bookings
- confidence: sure

## Show duration documentation omits the end imposed on a motion that freezes after
- where: src/types/show.ts:146 (Show.duration)
- scenario: A show supplies duration 1000 and a kind cue starting at 200 with freeze 'after'. If the factory returns a motion, playKind gives the factory length 800 and keeps the placement end at 1000. The Show.duration contract says the cue gets no end, although KindCue.length and playKind distinguish motions.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: missing motion exception in the duration contract
- confidence: sure

## A held ticker redraws after all its mixes are inert
- where: src/types/ticker.ts:63 (Ticker.after)
- scenario: Add an ungridded mix running a short animation, add a second already-inert mix, then hold the ticker. While the first mix is active, its immediate next time short-circuits the dues scan, so the second mix has no entry. On the first frame after the animation's finishing sync, the final due for the first mix is Infinity and the second is still missing. With neither mix woken, the missing due defaults to this frame's timestamp and calls after anyway, even though both were inert for the whole frame.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: a skipped due calculation is treated as a due boundary
- confidence: sure

## The outline's role explanation omits explicitly muted blend members
- where: src/types/outline.ts:110 (OffLane)
- scenario: Give a blend a muted member with an ordinary keys patch on a numeric channel. After a probe, the member's outline says 'role' because whyOff rejects a muted blend member before checking the patch or other role members. A graph tool following OffLane's explanation can only attribute this to a motion or another member, neither of which is needed.
- evidence: read
- severity: low
- fix: none
- size: line
- cause: undocumented role rejection for muted blend members
- confidence: sure

## A paused empty transport reports an immediate next frame despite its grid
- where: src/types/transport.ts:69 (Transport.next)
- scenario: Sync a transport with grid 100 at host time 0, pause it at mix time 50, and ask next with a host timestamp after the pause. With no mixes attached, nextFrameOn returns that timestamp immediately. The documented Mix.next rule for a paused clock between grid boundaries gives Infinity, and that is what the same grid reports through a member mix. A host using next directly to schedule clock updates sees a frame due on every iteration.
- evidence: read
- severity: low
- fix: src/engine/time/grid-set.ts
- size: function
- cause: empty transport bypasses both the grid and clock state
- confidence: sure

## Files read

src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/transport.ts

<!-- done: 5 findings, files read: 6 -->
