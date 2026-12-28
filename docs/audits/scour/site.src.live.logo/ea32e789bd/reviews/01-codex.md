## A standing logo bypasses the blur fade
- where: site/src/live/logo.ts:267 (playLogo / frame)
- scenario: Leave a non-Home page while its logo is napping in the first standing scene. The nap has removed the loop's blur listener, so the logo never starts the gain fade. If the window loses focus just before a frame decides to nap, stopping the loop instead clears the fade and restores full gain.
- evidence: read
- severity: medium
- fix: site/src/live/logo.ts, site/src/live/loop.ts
- size: design
- cause: napping destroys the focus-settling loop
- confidence: sure

## The Home logo skips the required blur settle
- where: site/src/live/logo.ts:286 (playLogo / go)
- scenario: Switch windows while the Home logo is animating. The logo loop explicitly disables settling and supplies no mixes to settle, so it stops at the last drawn pose instead of fading to rest over 400 ms as CLAUDE.md requires.
- evidence: read
- severity: medium
- fix: site/src/live/logo.ts
- size: function
- cause: shared-clock loop opts out of settling
- confidence: sure

## A paused Home logo can miss a keyboard-focus repaint
- where: site/src/live/logo.ts:247 (playLogo / frame)
- scenario: With Home's transport paused and the logo loop still between its last draw and its freeze check, tab onto the logo link. The handler enables the rainbow and calls thaw, but awake leaves drawn intact because the loop still exists. At the next eligible frame, the unchanged shared time and absent pointer cause the loop to stop before drawing the newly enabled layer.
- evidence: read
- severity: medium
- fix: site/src/live/logo.ts
- size: function
- cause: clock-change test discards input invalidation
- confidence: sure

## A stationary pointer can leave a bright halo frozen after it exits
- where: site/src/live/logo.ts:267 (playLogo / frame)
- scenario: Hover over the standalone logo during its opening still stretch, keep the pointer stationary for over a second, then leave the link quickly. Pointerleave starts the halo's 500 ms fall, but the nap check only measures time since the last pointermove. It can stop drawing on the first frame of the fall and leave the halo visible until the next hue change.
- evidence: read
- severity: medium
- fix: site/src/live/logo.ts
- size: function
- cause: nap eligibility measures pointer motion instead of the halo's fall
- confidence: sure

## Nap deadlines use mix milliseconds as wall milliseconds
- where: site/src/live/logo.ts:273 (playLogo / frame)
- scenario: Pause the standalone logo's transport at rate 0 during its first standing stretch, as the logo test does. With a real standing span, the nap timer keeps firing even though the hue and scene can no longer reach their deadlines. At faster playback the same assumption oversleeps the boundary and skips the beginning of the sweep.
- evidence: read
- severity: medium
- fix: site/src/live/logo.ts
- size: function
- cause: nap delay assumes forward playback at rate 1
- confidence: sure

## A theme rebuild leaves the caller's canvas detached after teardown
- where: site/src/live/logo.ts:354 (playLogo / rebuild)
- scenario: Mount the logo on a canvas, change the system theme, and let the replacement draw. Calling the returned disposer stops the replacement but leaves its clone in the DOM and the supplied canvas detached. Mounting again on the original element then draws off-DOM.
- evidence: read
- severity: low
- fix: site/src/live/logo.ts
- size: function
- cause: canvas replacement has no inverse at teardown
- confidence: sure

## A failed theme rebuild leaves a stray canvas and queues the working sign for removal
- where: site/src/live/logo.ts:357 (playLogo / rebuild)
- scenario: Change the system theme while WebGL cannot allocate a second context. The rebuild inserts a new canvas before attempting to create the replacement sign. If creation throws, the inserted canvas and pending retirement remain, and the next rebuild retires the working sign before it has a replacement.
- evidence: read
- severity: low
- fix: site/src/live/logo.ts
- size: function
- cause: rebuild publishes the replacement before creation succeeds
- confidence: sure

## Files read

site/src/live/logo-rest.ts
site/src/live/logo.ts
site/src/live/sign.ts

<!-- done: 7 findings, files read: 3 -->
