## Taking a ticker hold invokes after on a frame with no visual change
- where: src/types/ticker.ts:69 (Ticker.hold)
- scenario: Add an inert mix, let its initial wake frame finish, then call hold to keep syncs coming while the mix stays inert. The first held frame runs after callbacks because hold calls wake and frame initializes drawn from woken. The hold contract reserves that extra after call for wake.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: hold uses the visual wake path
- confidence: sure

## A booking taken for the current outside-clock time cannot be canceled before that clock advances
- where: src/types/place.ts:257 (Booker.cancel)
- scenario: Schedule a hit at the first sync's timestamp against an audio clock. The booker takes it at the clock's current reading and the host immediately cancels the booker or seeks while the audio clock still returns that reading. The cancellation callback is skipped because the newly issued booking was already flagged played by the inclusive comparison. The outside clock has yet to pass the booking's time, so the recorded behavior requires calling its cancellation callback.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: initial played flag uses an inclusive comparison
- confidence: sure

## A ticker accepts refreshes faster than its stated frame cap
- where: src/types/ticker.ts:25 (TickerOptions.fps)
- scenario: Use a 60 fps cap on a 120 Hz display. After a missed refresh makes a sync occur 25 ms after the previous sync, the ticker advances its grid by only 16.67 ms. It then accepts the very next refresh 8.33 ms later because it is due on the old grid. That produces two syncs one refresh apart despite the documented minimum interval between accepted frames.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: grid deadline advances independently of the previous actual sync
- confidence: sure

## Files read
src/types/outline.ts
src/types/place.ts
src/types/show.ts
src/types/ticker.ts
src/types/timing.ts
src/types/transport.ts

<!-- done: 3 findings, files read: 6 -->
