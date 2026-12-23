## A voice that starts and finishes between booker syncs loses its late hits
- where: src/engine/time/transport/book.ts:316 (Book.hits)
- scenario: Sync with a booker whose ahead is 50 ms and late is 150 ms, then cue a 100 ms voice to start at host time 100 with a hit 50 ms into it. If the next sync is at 210, the voice has retired after playing the hit at 150. The retired scan ignores it because the booker has never made a track for it. It should take the hit 60 ms late, just as it does for a voice already present at the first sync.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: retired scans require a track from an earlier sync
- confidence: sure

## A new announcement at the seek timestamp is silently skipped
- where: src/engine/time/transport/book.ts:278 (Book.marks)
- scenario: With history, a running booker and a 40 ms late window, seek and then immediately announce a mark with the default time. Announce stamps it at the current transport host coordinate. Sync 16 ms later. The new mark is in the late window, but the seek floor rejects it because its timestamp equals the seek timestamp. The floor should exclude marks from before the seek, while this announcement was created afterward.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts, src/engine/mix/hosts.ts
- size: design
- cause: seek cutoff tracks timestamp without announcement identity
- confidence: sure

## An outside clock jump makes a played booking play twice
- where: src/engine/time/transport/book.ts:370 (Book.scan), src/engine/time/transport/book.ts:283 (Book.marks)
- scenario: At host time 0, book a hit for host time 100 with the outside clock reading 1000. At host time 20 the outside scheduler's clock has jumped to 1200 and already run the booking for 1100. Book resyncs its estimate and sees that the old booking moved. Since the old host time is still in the future, it retracts the already played take and takes the same hit again at 1280. Announcements follow the same path. It should leave an item the outside scheduler has already played alone, as it does when a rebase detects that the outside clock passed an item.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: retiming uses the old host deadline as the test for whether the outside scheduler played the booking
- confidence: sure

## A held ticker can sync every frame while skipping its after callbacks
- where: src/engine/time/transport/ticker.ts:160 (ticker.frame)
- scenario: Add an inert mix and hold the ticker, or hold a ticker with no mixes to schedule another animation. After the first frame, the ticker keeps running but never calls the registered after callback. The public after contract promises a callback on each frame after sync, including frames the caller explicitly keeps running with hold. The same discrepancy with gridded mixes is asserted by the existing ticker-grid test.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts, src/types/ticker.ts, test/engine/time/transport/ticker-grid.test.ts
- size: design
- cause: draw detection gates a callback documented as a frame notification
- confidence: sure

## A reversing owner hides a forward hit on a backward child
- where: src/engine/time/transport/book-items.ts:57 (peak)
- scenario: Give an owner a rate of -1 and a seek of 100 ms, and cue a child under it at owner time 0 at rate -1 with a seek of 200 ms. Ramp the owner from -1 to +1 over 100 ms. The child's elapsed time rises from 100 to 125 at the owner's turn and falls back to 100 at the end. With ahead 0, a late window of 100 ms, and syncs at the start and end of the ramp, the child should take a hit at 120 ms late. Both peak scans reject the owner's negative-to-positive ramp, so the child is scanned only to 100 and never delivers that hit.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book-items.ts
- size: function
- cause: turning points are classified by the owner's local rate instead of the hit voice's effective elapsed time
- confidence: sure

## An outside clock suspension leaves an old booking scheduled after it should be retaken
- where: src/engine/time/transport/book.ts:373 (Book.scan), src/engine/time/transport/book.ts:284 (Book.marks)
- scenario: Book a hit for host time 100 and outside time 1100 at host time 0, then suspend the external audio clock at 1000 while the host continues. Sync at host time 120 with a 40 ms late window. The resynced mapping moves the booking by more than 1 ms and the old booking is still queued at outside time 1100. The booker keeps it because both host times are already due, then deletes the hit's record. It should cancel the still-queued schedule and retake the hit late at the outside clock's current reading. Marks also keep their stale schedule.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: retiming treats a passed host deadline as played even when the outside clock has yet to reach the booking
- confidence: sure

## A wake from an after callback can leak a sleep timer past ticker close
- where: src/engine/time/transport/ticker.ts:118 (ticker.sleepUntil), src/engine/time/transport/ticker.ts:186 (ticker.frame)
- scenario: Run a gridded mix whose next boundary is at 1000 ms. In the first after callback call ticker.wake() once. That queues a frame immediately, and the end of the same frame also arms a sleep timer. The woken frame runs before the boundary and arms a second sleep timer, overwriting the first handle. Close the ticker before the boundary. Only the second timer is canceled. The first still fires and requests an animation frame on the closed ticker.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: frame tail arms a sleep while a wake frame is pending
- confidence: sure

## Seeking between syncs retracts takes the outside clock already played
- where: src/engine/time/transport/book.ts:225 (Book.sought)
- scenario: At a sync with host time and outside time both 0, book a sound for time 100. Let the outside scheduler start the sound at 100, then seek the mix at outside time 120 before the next sync. Book.sought still uses host time 0, so it calls the booking's cancel and can stop the sound already playing. It should retract only outstanding bookings. Canceling the booker in the same interval reads the outside clock and correctly leaves that take alone.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: seek teardown compares bookings with the last host sync and never checks the current outside clock
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts
src/engine/time/transport/doze.ts
src/engine/time/transport/ticker.ts

<!-- done: 8 findings, files read: 4 -->
