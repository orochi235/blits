## A booking taken exactly at the outside clock’s current time cannot be canceled
- where: src/types/place.ts:209 (BookOptions)
- scenario: Use the documented performance clock with host and outside timestamps equal, and sync on an announced mark’s timestamp. The take schedules it for the current clock reading. Cancel immediately while the outside clock still reads that same time, as on a millisecond-resolution clock. The cancel callback is skipped because Book.sync initialized played with at <= c. At equality the decision and playedBy say the booking is still about to play, so cancellation should retract it.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: taking at the current clock reading also marks the booking played
- confidence: sure

## Starting a hold forces an after callback on an unchanged frame
- where: src/types/ticker.ts:73 (Ticker.hold)
- scenario: Add a gridded mix, let its first sync run at 0, then call hold while the ticker is sleeping until 100 ms. The queued frame at 16 ms runs after callbacks despite reaching no boundary. hold calls wake, which sets the same forced-draw flag as an explicit wake. The hold contract says it keeps syncs coming without calling after on an unchanged frame.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: hold uses the explicit wake path
- confidence: sure

## The outline exposes a moving end anchor for a show cue whose end is fixed to its start
- where: src/types/outline.ts:66 (OutlineVoice.anchor)
- scenario: Use the running anchored cue from test/values/motion/show.test.ts, where b starts at 500 and has length 600. Fade its anchor target a so a ends at 600 instead of 1000. The actual b still ends at 1100. The outline copies b’s end as { after: 'a', by: 100 }, which tells a graph using the public Placement rules that b ends at 700. The outline needs to represent the derived end’s dependence on the fixed start.
- evidence: read
- severity: low
- fix: src/engine/mix/describe.ts, src/engine/time/place.ts
- size: design
- cause: outline discards the private anchored length while copying its placeholder end
- confidence: sure

## Files read

src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/transport.ts

<!-- done: 3 findings, files read: 6 -->
