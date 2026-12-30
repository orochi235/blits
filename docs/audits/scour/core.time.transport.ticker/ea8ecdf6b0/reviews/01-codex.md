## A capped ticker can discard the first frame after its clock rewinds
- where: src/engine/time/transport/ticker.ts:186 (frame)
- scenario: Use the injected animation-frame scheduler from the ticker tests with fps 60 and a busy mix. Deliver frames at 0, 25, and 24 ms. The 25 ms sync advances the pacing grid only to 16.67 ms. At 24 ms the ticker detects the rewind relative to the last synced timestamp (25 ms), but its cap sees a positive 7.33 ms gap from the pacing grid and skips the frame. If the controlled clock stays at 24 ms, every subsequent frame is skipped. The first backward frame should sync and restart the pacing grid at 24 ms.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: line
- cause: cap tests for rewind against the pacing grid instead of the last synced timestamp
- confidence: sure

## A removed mix can restart a stopped ticker through an in-flight wake
- where: src/engine/time/transport/ticker.ts:262 (ticker.add)
- scenario: Register a mix onWake listener before adding the mix to a ticker. Have that listener call the remove returned by add and then stop the ticker. Cue the mix after a sync. Mixer.wake iterates a snapshot, so it still calls the ticker listener after removal and stop. That listener schedules a frame and calls after even though the removed mix no longer owns a registration. The ticker should stay stopped.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: line
- cause: wake listener does not check that its registration is still current
- confidence: sure

## Adding a mix on a shared transport produces repeated asynchronous sync errors
- where: src/engine/time/transport/ticker.ts:203 (frame)
- scenario: Create a gridless mix on a shared transport, cue a looping patch, and pass the mix to ticker.add. The mix satisfies Ticked and add subscribes successfully. Every attempted sync throws because only the transport can move its clock. The ticker forwards the error on a microtask, then the still-stirred mix asks for another frame and the cycle repeats. The incompatible registration should be rejected at add, or excluded by the types, with the caller directed to add the transport.
- evidence: read
- severity: medium
- fix: src/types/ticker.ts, src/types/mix.ts, src/engine/time/transport/ticker.ts
- size: design
- cause: accepted Ticked shape does not guarantee ownership of the clock
- confidence: sure

## A failed frame request can leave an add or hold with no way to release it
- where: src/engine/time/transport/ticker.ts:270 (ticker.add), src/engine/time/transport/ticker.ts:300 (ticker.hold)
- scenario: Supply a custom raf adapter that throws when its backing scheduler is temporarily unavailable. Call add or hold when no frame is pending. Both throw before returning their cleanup function, but add has already subscribed to the mix and counted its registration, and hold has already incremented its count. Once the adapter recovers and the ticker wakes, the failed add still syncs its mix or the failed hold keeps pulling frames indefinitely. The failed operation should leave no registration or hold behind.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: registration and hold changes are committed before requesting a frame without rollback
- confidence: sure

## Close can call a wake unsubscriber twice through its own remove handle
- where: src/engine/time/transport/ticker.ts:320 (ticker.close)
- scenario: A custom Ticked wake subscription returns an unsubscriber that releases its listener and invokes the ticker remove handle as part of disposing the source. Calling close enters that unsubscriber while the registration is still in the map. Its call to remove sees the active registration and enters the same unsubscriber again, potentially releasing the underlying resource twice. Removes should do nothing once close begins, as the Ticker.close contract specifies.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: line
- cause: remove checks registration identity but ignores closed state
- confidence: sure

## Removing a sleeping mix can leave its wake subscription attached
- where: src/engine/time/transport/ticker.ts:282 (remove returned by ticker.add)
- scenario: Give the ticker an injected now clock and two gridded mixes with different upcoming boundaries. Let the ticker sleep, then remove the earlier mix while the clock adapter throws because its source is temporarily unavailable. The remove deletes the mix from the maps and settles toward the later boundary. When settle reads now and throws, remove never calls the earlier mix's unsubscriber. Retrying remove and closing the ticker both miss the deleted registration. The mix's subscription should be released even if replanning the wait fails.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: line
- cause: replanning the wait can throw before listener cleanup
- confidence: sure

## Files read

src/engine/time/transport/ticker.ts

<!-- done: 6 findings, files read: 1 -->
