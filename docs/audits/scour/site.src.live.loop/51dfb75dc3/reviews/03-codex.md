## Resuming inside a frame starts two animation chains
- where: site/src/live/loop.ts:120 (loop)
- scenario: A frame synchronously holds and then releases its root, or releases it before the frame returns after a reentrant hold. The resume handler queues a tick, then the current tick queues another. Each callback can continue its own chain, and teardown cancels only the last stored ID.
- evidence: read
- severity: low
- fix:
- size: function
- cause: resume and the active tick both schedule a successor
- confidence: sure

## Blur settling can step past the fade cutoff after a stalled frame
- where: site/src/live/settle.ts:48 (fadeToRest)
- scenario: A mix at rate 1 last synced at 100 ms. Blur runs at 250 ms, then the next frame arrives at 520 ms. The guard estimates 270 ms of progress, so it lets the frame sync. The clock actually advances 420 ms, completing the 400 ms fade and retiring the voice before focus can bring it back.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts
- size: function
- cause: blur event time used as the last sync timestamp
- confidence: sure

## Reduced motion can retire voices during blur instead of preserving them for focus
- where: site/src/live/settle.ts:41 (fadeToRest)
- scenario: Blur a demo whose mix honors reduced motion. Blits shortens the explicit fade to zero for that mix, so the blur retires the voices immediately. The later rise operates on handles that can no longer restore them.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: settling assumes an explicit fade duration survives motion reduction
- confidence: sure

## Logo idle shutdown can abandon a blur fade
- where: site/src/live/logo.ts:198 (playLogo)
- scenario: Leave the wordmark idle until it is about to return to its standing scene, then switch windows. If the standing scene begins while blur settling is running, the next eligible logo frame calls the loop teardown. On focus the logo creates a fresh loop with no record of the voices faded by the old one, so it can finish retiring them instead of bringing them back.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts
- size: function
- cause: idle teardown discards the in-progress settle
- confidence: sure

## Canvas demo keeps running when it has no drawing context
- where: site/src/live/start/field.ts:17 (field)
- scenario: If the browser cannot allocate a 2D context, the stage is blank while the ripple mix and animation loop run indefinitely. The controls still present a running demo, and no rendering failure is surfaced.
- evidence: read
- severity: low
- fix: site/src/live/start-canvas.ts
- size: function
- cause: missing rendering context is treated as a successful setup
- confidence: sure

## Pointer swell clips the outermost canvas dots at ordinary viewport widths
- where: site/src/live/start-canvas.ts:50 (run)
- scenario: In a 320 px canvas, the center of the first column is 4 px from the edge. Point at that dot during a ripple crest and its radius reaches 8 px, so about half of the dot is clipped by the canvas bitmap. The same issue occurs on the last column.
- evidence: read
- severity: low
- fix: site/src/live/start/field.ts
- size: function
- cause: drawing uses a grid inset smaller than the animated radius
- confidence: sure

## The logo mix cannot be sought from the debug panel
- where: site/src/live/logo.ts:112 (playLogo)
- scenario: Open a page with the debug panel and try to scrub the logo mix back through an effect. The logo supplies a name but no history, and Bree creates its internal mix without history, so the logo cannot restore the earlier mix state as CLAUDE.md requires.
- evidence: read
- severity: medium
- fix: site/vendor/bree/marquee.ts, site/vendor/bree/marquee-api.ts
- size: function
- cause: no history configured for the marquee mix
- confidence: sure

## A stopped logo still supplies a stale hue phase
- where: site/src/live/logo.ts:96 (playLogo)
- scenario: Start a logo, let its hue advance, then call its returned stop function. A later explainer that uses logoAt() still starts from the removed logo's final phase even though there is no running logo, because teardown leaves the registered reader in place.
- evidence: read
- severity: low
- fix: site/src/explainers/hues.ts
- size: function
- cause: global phase reader has no matching unregister operation
- confidence: sure

## Focusing the logo link animates its rainbow with reduced motion enabled
- where: site/src/live/logo.ts:168 (playLogo)
- scenario: With reduced motion enabled, tab to the logo link. The standing program and base hue suppression are in effect, but focus still cues Bree's continuously animated rainbow layer. Enabling reduced motion while already focused also leaves that layer running.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: motion preference is applied to the program and base hue only
- confidence: sure

## The logo ignores active hue steering after its idle timeout
- where: site/src/live/logo.ts:198 (playLogo)
- scenario: Leave the home explainer visible with its tint active and stop interacting. When the logo reaches its idle stop, the explainer keeps changing its tint but the logo stops reading the steering callback and holds its last hue until a window input event.
- evidence: read
- severity: low
- fix:
- size: function
- cause: idle guard ignores the active steering source
- confidence: sure

## A sought pause resumes at the speed from a later pause
- where: site/src/live/play.ts:39 (toggle)
- scenario: Pause at rate 0.5, resume, then change to rate 2 and pause again. Use the panel to seek back to the first pause. The restored clock rate is zero and the button correctly says Play, but clicking it resumes at 2 because the control's remembered speed stayed on the later branch.
- evidence: read
- severity: low
- fix:
- size: design
- cause: resume speed is kept outside the clock's seekable state
- confidence: sure

## Changing the motion preference while the logo is idle leaves the old image on screen
- where: site/src/live/logo.ts:134 (playLogo)
- scenario: Let the logo reach its idle stop while its base hue is visibly shifted, then enable reduced motion without interacting with the page. The media listener restarts the standing program and zeroes the hue voice, but there is no animation frame to draw the change until unrelated window input wakes the logo.
- evidence: read
- severity: low
- fix:
- size: function
- cause: motion preference changes do not wake the idle renderer
- confidence: sure

## The logo exceeds its frame cap on a 70 Hz display
- where: site/src/live/logo.ts:197 (playLogo)
- scenario: At 70 Hz, two frame intervals total about 28.57 ms and exceed the 28.33 ms threshold. The logo draws on every second frame, for 35 frames per second despite the documented cap of 30.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed jitter allowance lowers the minimum frame interval
- confidence: sure

## The held loop can advance a freshly mounted demo
- where: site/src/live/loop.ts:123 (loop)
- scenario: Pause the Get started demo and scroll it offscreen and back. Live remounts it while its root is still held. The DOM demo has already synced in setup, so the unconditional initial draw syncs again and advances the voices by the elapsed time before the first frame, even though the demo is paused.
- evidence: read
- severity: low
- fix: site/src/live/start-dom.ts, site/src/live/start-canvas.ts
- size: function
- cause: initial held paint uses an advancing frame callback
- confidence: sure

## Files read

site/src/live/demo.ts
site/src/live/logo.ts
site/src/live/loop.ts
site/src/live/play.ts
site/src/live/settle.ts
site/src/live/sign.ts
site/src/live/start-canvas.ts
site/src/live/start-dom.ts
site/src/live/start/field.ts
site/src/live/start/row.ts

<!-- done: 14 findings, files read: 10 -->
