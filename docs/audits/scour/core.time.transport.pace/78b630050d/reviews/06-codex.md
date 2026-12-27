## An exception reading a mix's inert state stops the ticker
- where: src/engine/time/transport/ticker.ts:198 (frame)
- scenario: Register a custom `Ticked` whose `inert` getter reads a renderer that can throw after disposal, alongside a healthy mix. If that read throws in the post-sync check, the frame exits before checking later mixes or scheduling another frame. The healthy mix stops too, despite the ticker's promise to report a mix's exception asynchronously and keep running.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unguarded inert read in frame scheduling
- confidence: sure

## Closing a ticker during wake subscription leaves the new subscription attached
- where: src/engine/time/transport/ticker.ts:230 (add)
- scenario: A custom `Ticked.onWake` installs a listener and synchronously closes the ticker during registration, then returns the unsubscribe. Close sees no registration to clean up. The returning `add` stores the registration on the closed ticker, and a later `close` exits immediately. The listener stays attached even though close promises to release every mix.
- evidence: read
- severity: low
- fix:
- size: function
- cause: registration published after reentrant teardown
- confidence: sure

## Past announcements accumulate on a bare transport running backward
- where: src/engine/time/transport/announce.ts:86 (landAnnounced)
- scenario: Use a bare transport with rate -1 to run a scrub clock backward and announce a named score mark at each sync. At the next sync each previous mark is behind in host time but above the new mix time. Both retention checks pass indefinitely, so the mark list grows on a transport with no history or bookers. Past marks should be released as their host timestamps leave the booking window.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: expiration uses mix-time ordering for host-time announcements
- confidence: sure

## Announcing a bookable mark leaves the ticker asleep
- where: src/engine/time/transport/announce.ts:50 (announce)
- scenario: Register a booker on an otherwise idle mix, add the mix to a ticker, and let it sleep. Announce a matching mark for a host time a short way ahead. The new mark would make the booker's pending check keep the mix awake, but neither the mix nor transport announcement path signals a wake. The ticker never syncs to hand the mark to the booker unless something else wakes it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: recording an announcement does not notify wake listeners
- confidence: sure

## A reversing bare clock answers the wrong host timestamp for its current time
- where: src/engine/time/transport/pace.ts:139 (timeOf)
- scenario: On a bare transport, call `sync(100)`, set `rate = -1`, then call `sync(110)`. The retained pace runs from mix time 100 at host time 100 to mix time 90 at host time 110. `when(90)` now answers 100 because the equal-to-now path calls the forward-only inverse, even though `time(100)` is 100 and host time 110 is the crossing on the retained clock.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: forward-only inversion used for a negative-rate clock
- confidence: sure

## The history cutoff drops the clock that first reached the retained boundary
- where: src/engine/time/transport/pace.ts:287 (firstKept)
- scenario: Use a transport with 100 ms of history. Sync at 0 and 100, set rate 0, sync at 200, resume at rate 1, and sync at 300. Current mix time is 200, so history still reaches mix time 100. Shedding through both clocks anchored at mix time 100 makes `when(100)` return host time 200, the resume, although the mix first reached the retained boundary at host time 100.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inclusive pruning across a plateau at the retention boundary
- confidence: sure

## The ticker draws a grid frame before its boundary
- where: src/engine/time/transport/ticker.ts:182 (frame)
- scenario: Give an active mix a 100 ms grid starting at host time 0. If a frame lands at 99.5 ms with no wake, the ticker syncs it and treats it as having reached the boundary, calling `after` even though the mix still samples the 0 ms cell. It then calls `after` again when a frame actually reaches 100 ms. The documented callback skips frames that reach no boundary.
- evidence: read
- severity: low
- fix:
- size: line
- cause: frame-timing slack also applied to draw eligibility
- confidence: sure

## A reset frame clock loses the first draw after the reset
- where: src/engine/time/transport/ticker.ts:182 (frame)
- scenario: Run a capped ticker with an active ungridded mix and the scripted frame clock used in the clock-reset test. Feed frames at 10000, 0 and 17 ms. The ticker resets its FPS grid and syncs at 0, but compares that frame against the mix's cached due time of 10000 and skips `after`. A continuously changing mix should draw the frame at 0 too.
- evidence: read
- severity: low
- fix:
- size: function
- cause: clock rollback resets cadence without invalidating draw deadlines
- confidence: sure

## A mix removed during a later scheduling callback can keep the ticker running
- where: src/engine/time/transport/ticker.ts:206 (frame)
- scenario: Add an always-active mix first and a second mix whose `next` removes the first mix and returns Infinity. The first mix has already set the frame's minimum deadline to the current timestamp. Removing it deletes its cached deadline but leaves that local minimum intact, so the ticker runs another sync even though the sole remaining mix needs no frame.
- evidence: read
- severity: low
- fix:
- size: function
- cause: deadline minimum computed across registrations removed before scheduling
- confidence: sure

## Files read

src/engine/time/transport/announce.ts
src/engine/time/transport/doze.ts
src/engine/time/transport/pace.ts
src/engine/time/transport/ticker.ts

<!-- done: 9 findings, files read: 4 -->
