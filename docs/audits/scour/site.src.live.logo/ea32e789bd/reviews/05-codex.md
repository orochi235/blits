## A napping logo skips the window blur settle
- where: site/src/live/logo.ts:271 (frame)
- scenario: On a page outside Home, switch windows during the opening standing nap. Starting the nap stopped the loop and removed its blur listener, so the visible logo never starts its 400 ms settle. If blur arrives just before a nap instead, the same stop can cancel a settle already in progress.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the nap tears down the focus lifecycle
- confidence: sure

## The Home logo skips the window blur settle
- where: site/src/live/logo.ts:286 (go)
- scenario: Switch windows while the Home explainer and its logo are playing. The shared-clock logo loop explicitly disables settling, so its own mix gain stays up when the loop stops on blur. The repository requires a demo on a shared transport to pass its own mixes to the settle.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: settling disabled on the shared-clock path
- confidence: sure

## A logo nap can freeze a halo just as it starts to fade
- where: site/src/live/logo.ts:267 (frame)
- scenario: Leave the pointer over the logo for more than a second, then move straight off during a still stretch. The pointerleave handler starts the halo's 500 ms fall, but only pointermove on the host updates `stirred`. The next frame can nap for seconds with a still-bright halo, which should fade continuously on departure.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: nap eligibility measures time since pointer movement instead of the halo transition
- confidence: sure

## A faster debug clock sleeps past the next logo animation
- where: site/src/live/logo.ts:273 (frame)
- scenario: Set the standalone logo transport to 2× in the debug workflow during its opening standing scene. A hue change 2 seconds away in mix time should start after 1 second of wall time, but the timeout sleeps for 2 seconds and the next sync jumps over the intervening frames.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: forward mix duration used directly as a wall timeout
- confidence: sure

## A second rebuild removes the only painted canvas before its replacement is ready
- where: site/src/live/logo.ts:340 (rebuild)
- scenario: Change the theme twice before a replacement sign can draw, or change the theme just as Home attaches its clock. The second rebuild immediately retires the last painted canvas, then keeps the undrawn first replacement until the newest canvas draws. The lit rail can show a blank logo in that interval.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pending replacement treated as the painted predecessor
- confidence: sure

## Leaving the logo while Home is paused can leave the rainbow showing
- where: site/src/live/logo.ts:247 (frame)
- scenario: Pause Home, hover over the logo until the rainbow is visible, then move off without focusing the link. Pointerleave disables the layer and calls `thaw`, but the loop is already running. With the pointer now outside and shared time unchanged, its next frame stops before calling the drawing ticker, leaving the old pixels until another wake.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unchanged clock time suppresses drawing after a visual change
- confidence: sure

## Stopping the logo from its draw callback can restart its loop after teardown
- where: site/src/live/logo.ts:259 (frame)
- scenario: A caller uses the returned stop function inside `onDraw` to dispose of the sign after its first frame. During a qualifying standing stretch, the enclosing frame continues and arms a nap after cleanup. Its timer calls `go`, starting another loop on a destroyed sign with no remaining caller to stop it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame continues scheduling after a callback disposes the sign
- confidence: likely

## Files read

site/src/live/logo-rest.ts
site/src/live/logo.ts
site/src/live/sign.ts

<!-- done: 7 findings, files read: 3 -->
