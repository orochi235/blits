## Blurring the Home logo skips the gain fade
- where: site/src/live/logo.ts:286 (go)
- scenario: Switch windows while the Home logo is visibly moving. Its loop has settling disabled, so the logo freezes at its current brightness and resumes without the required 400 ms fades.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared-clock branch disables settling
- confidence: sure

## A standalone logo nap bypasses or interrupts the blur fade
- where: site/src/live/logo.ts:267 (frame)
- scenario: Switch windows while the standalone logo is napping in its first scene. Its loop has already been torn down, so no blur listener starts the fade. If blur lands just before a nap instead, the first settling frame can take the nap path and clear the fade before it reaches rest.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts
- size: design
- cause: nap tears down the loop that owns focus and settling
- confidence: sure

## The pointer halo can freeze midway through fading out
- where: site/src/live/logo.ts:267 (frame)
- scenario: Off Home, hold the pointer still over the logo for over a second, then move it directly off the link while scene zero is standing and the hue is steady. Pointer leave starts a 500 ms halo fade, but the nap check measures time since the last pointer move over the link, so it can stop rendering the next frame and leave the halo visible until the nap ends.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: nap gate measures pointer motion rather than fade progress
- confidence: sure

## The standalone logo stops drawing an active focus rainbow after idling
- where: site/src/live/logo.ts:262 (frame)
- scenario: Tab to the logo link off Home and leave keyboard focus there for over 30 seconds. At the next standing scene the frame loop stops, freezing the focused rainbow until unrelated input. The idle check ignores active focus and hover effects that the nap check below explicitly keeps drawing.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: idle shutdown ignores active interaction layers
- confidence: sure

## Logo seeks and paused edits can leave the canvas on the old frame
- where: site/src/live/logo.ts:282 (go)
- scenario: Pause the logo in the debug panel and seek or edit a visible voice while its frame loop is still installed. The loop's repaint callback is empty, and the logo's wake and seek listeners leave an installed loop alone. On Home a same-time update can also be discarded by the shared-clock freeze test. The canvas should redraw on seeks and visible edits even when the clock stands still, as CLAUDE.md requires.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: rendering is confined to the advancing-frame path
- confidence: sure

## A stationary pointer's halo starts at the top-left when the logo loads underneath it
- where: site/src/live/logo.ts:191 (start)
- scenario: Load a page with the cursor already over the middle of the logo and leave it still. The initial hover check turns the halo on, but the position remains at dot (0, 0) until the link gets a pointermove. Entering from outside can likewise reuse the previous position until a move is delivered.
- evidence: read
- severity: low
- fix:
- size: function
- cause: halo activation does not require a current pointer position
- confidence: sure

## A failed replacement can leave a blank canvas layered over the working logo
- where: site/src/live/logo.ts:357 (rebuild)
- scenario: Change theme when the browser cannot allocate a second WebGL context. The clone is inserted before createMarquee runs. If creation throws, the clone stays above the old canvas, and the next rebuild calls the failed attempt's retire callback and destroys the old sign even though its replacement never drew.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replacement DOM and retirement committed before successful initialization
- confidence: likely

## Stopping a rebuilt logo leaves its generated canvas in the rail
- where: site/src/live/logo.ts:369 (playLogo)
- scenario: Start the logo, toggle theme and let the replacement draw, then call the returned teardown. The original canvas has been removed, but teardown only destroys the replacement sign and leaves its generated canvas in the rail. A caller restarting with the original canvas now draws into a detached element.
- evidence: read
- severity: low
- fix:
- size: function
- cause: teardown does not undo the canvas replacement
- confidence: sure

## Files read

site/src/live/logo-rest.ts
site/src/live/logo.ts
site/src/live/sign.ts

<!-- done: 8 findings, files read: 3 -->
