## A small clock rewind can be skipped by a capped ticker
- where: src/engine/time/transport/ticker.ts:187 (frame)
- scenario: Give a busy ticker a scripted animation-frame clock and a 60 fps cap. Deliver frames at 0 ms and 25 ms, then rewind to 24 ms. The ticker detects the rewind against the last synced timestamp, but the cap compares 24 ms against its pacing grid at 16.67 ms and skips the frame. The rewind should sync immediately and restart pacing from 24 ms.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cap uses pacing grid to detect rewinds
- confidence: sure

## Closing can run a wake unsubscribe twice
- where: src/engine/time/transport/ticker.ts:320 (close)
- scenario: A custom Ticked returns an onWake cleanup that releases its resources and disposes the owner's registration by calling the remove returned by add. When close invokes the cleanup, the registration is still in unwakes. The nested remove finds it and invokes the same cleanup again. A cleanup that releases an external subscription should run once, and the ticker's documented remove handle should already be inert during close.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: close leaves live registrations visible to cleanup
- confidence: sure

## A removed mix can restart a stopped ticker during its current wake
- where: src/engine/time/transport/ticker.ts:262 (add)
- scenario: Register a mix's own onWake listener before adding the mix to a ticker. Have that listener remove the mix and stop the ticker when the mix changes. Mixer.wake takes a snapshot of its listeners, so it still invokes the ticker's old wake callback after the listener returns. The removed mix restarts the ticker and can cause an after notification. Once the registration is removed, its callback should have no effect.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: wake callback lacks a registration check
- confidence: sure

## Files read
src/engine/time/transport/ticker.ts
<!-- done: 3 findings, files read: 1 -->
