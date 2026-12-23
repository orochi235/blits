## A booker misses an in-window hit when its voice retires before the booker's first scan
- where: src/engine/time/transport/book.ts:317 (Book.hits)
- scenario: Sync at 0, cue a one-pass 200 ms voice with a hit at 150 ms, then register a booker with ahead 50 and late 150 before the next sync. If that frame stalls until 210, the voice is already retired. The retired scan requires an existing track, so the hit never reaches take despite being 60 ms late. Registering the booker before the initial sync makes the same stalled-frame hit work.
- evidence: read
- severity: medium
- size: function
- cause: retired scan requires an existing track
- confidence: sure

## A hit still queued on a suspended audio clock becomes impossible to cancel
- where: src/engine/time/transport/book.ts:159 (Book.sync)
- scenario: At host and audio time 0, book a hit 100 ms ahead on the audio clock. Suspend the audio context before it advances and let the mix sync at host time 100. The hit is still queued at audio time 100, but sync drops its booking because its host timestamp has arrived. Cancel the booker while the context is still suspended and resume audio. The hit plays because there is no longer a cancellation handle, even though the outside clock was still before the hit at cancellation.
- evidence: read
- severity: medium
- size: design
- cause: host time alone expires outside-clock bookings
- confidence: sure

## A backward child misses the top of its forward excursion when its owner reverses
- where: src/engine/time/transport/book-items.ts:57 (peak)
- scenario: Use the setup from the double-backward child test, with the owner and child each running at -1. Give the owner enough room to run backward and ramp it from -1 to +1 over 100 ms. Over that 100 ms the child gains 25 ms of elapsed and then loses it. A hit 15 ms ahead of the child's initial reading should book when the lookahead spans the ramp. The owner ramp fails the positive-to-negative test, leaving the scan's horizon at the child's end reading below the hit. The same sign check also excludes that turn from latePeak after the owner replaces the ramp.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: design
- cause: turn detection uses local rate signs for a composed clock
- confidence: sure

## Waking a ticker from an after callback can leave a timer alive after close
- where: src/engine/time/transport/ticker.ts:188 (frame)
- scenario: With an active gridded mix whose next boundary is a second away, call ticker.wake() once from an after callback. That queues a frame, and the current frame also arms a timer for the boundary. The queued frame runs with woken set and arms a second timer, overwriting the first handle. Close the ticker before the boundary. Only the second timer is canceled. The first still fires and asks for a frame after close.
- evidence: read
- severity: medium
- size: function
- cause: sleeping can arm a timer while a wake frame is pending
- confidence: sure

## Removing the last gridded mix leaves its boundary timer scheduled
- where: src/engine/time/transport/ticker.ts:217 (add removal callback)
- scenario: Add a gridded mix with a cue a minute away and let the ticker go to sleep toward its boundary. Remove the mix while keeping the shared ticker for later use. The timer remains scheduled for the former mix's boundary and still requests an empty frame. In a timer-driven Node host it can also keep the process running until that boundary.
- evidence: read
- severity: low
- size: function
- cause: removal leaves the old sleep deadline armed
- confidence: sure

## A hit exactly at a reversal is missed at the inclusive late cutoff
- where: src/engine/time/transport/book-items.ts:48 (latePeak)
- scenario: From elapsed 0 at mix time 0, ramp a voice from +1 to -1 over 200 ms and place a hit at elapsed 50, the maximum reached at mix time 100. With ahead 20 and late 20, sync at 0 and then at 120 after a stalled frame. The hit is exactly 20 ms late, which Book.sync permits, but latePeak excludes a peak at its lower bound (100). The current backward reading is below 50, so the hit never enters the batch.
- evidence: read
- severity: low
- size: function
- cause: exclusive lower bound for the peak scan
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts
src/engine/time/transport/doze.ts
src/engine/time/transport/ticker.ts

<!-- done: 6 findings, files read: 4 -->
