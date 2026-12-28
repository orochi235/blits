## A napping or idle logo misses the window blur settle
- where: site/src/live/logo.ts:271 (playLogo / frame)
- scenario: Switch to another window while the standalone logo is napping in its first scene or has already idled there. Both paths stop the loop and remove its blur listener, so the logo stays at full gain. For a nap, the timer later starts an already-unfocused loop that paints once without starting a fall.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: blur listener lives only in the drawing loop
- confidence: sure

## A standalone logo can cancel its own settle while gain is still changing
- where: site/src/live/logo.ts:267 (playLogo / frame)
- scenario: Blur an off-Home page just before the first frame on which the logo would nap in the standing scene. The loop starts lowering gain, but the nap check sees the stationary pose and hue and stops the loop. Stopping clears the settle and resets gain to 1, so the logo never draws the settled frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: nap check ignores the active gain transition
- confidence: sure

## Home's logo opts out of the blur settle
- where: site/src/live/logo.ts:286 (playLogo / go)
- scenario: Switch away from Home while the logo is animating. The logo's loop stops immediately because its settle is disabled, leaving the logo on its last drawn frame at full gain. The shared transport advances time but does not apply the Home player's gain to the separate logo mix.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: shared transport branch disables settling the logo mix
- confidence: sure

## The nap treats forward mix time as wall time
- where: site/src/live/logo.ts:269 (playLogo / frame)
- scenario: With the standalone transport playing at 2× in a standing stretch, if the next hue sweep is 2,000 mix ms away, the timer sleeps for 2,000 wall ms. The sweep begins after 1,000 wall ms and can finish before the next draw. Reverse playback also uses the wrong boundary because stillFor only looks forward.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wall timer assumes forward playback at unit rate
- confidence: sure

## A stationary Home clock can suppress the redraw requested during an active loop
- where: site/src/live/logo.ts:247 (playLogo / frame)
- scenario: Pause Home's transport and change reduced motion before the logo's next eligible frame, with the pointer away. Recolor changes the program and calls thaw, but awake returns because the loop is still running. The next frame sees the same shared time and stops before drawing, leaving the previous appearance onscreen until another wake.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: redraw requests do not invalidate the stationary-clock test
- confidence: sure

## The logo uses a separate clock to decide whether the halo finished fading
- where: site/src/live/logo.ts:183 (playLogo / follow)
- scenario: Move over the off-Home logo, stop moving while keeping the pointer there, then leave during a standing stretch. The last movement can already be more than a second old when the 500 ms halo fall begins. The next frame can nap immediately and leave a bright halo onscreen until the timer wakes it. The wall-clock test also runs out while the mix is paused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sleep eligibility uses time since pointer motion in place of the halo's mix state
- confidence: sure

## The logo's loop puts rendering in its sync callback
- where: site/src/live/logo.ts:255 (playLogo / frame)
- scenario: Change the standalone logo's transport while its loop is paused, including seeking from the panel. The loop's seek repaint calls the empty paint function, so it cannot display the changed pose through its repaint path. The logo routes all drawing through its frame callback and has to restart or wait for a frame instead of following the site's sync and paint contract.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ticker rendering is wired as sync with a no-op paint callback
- confidence: sure

## Stopping after a rebuild leaves the replacement canvas attached
- where: site/src/live/logo.ts:369 (playLogo teardown)
- scenario: Start the logo and change the theme. Once the replacement draws, the original supplied canvas is removed. Call the returned stop function and mount again using the original canvas reference. The replacement remains in the link while the new logo starts on the detached original.
- evidence: read
- severity: low
- fix:
- size: function
- cause: teardown destroys the replacement marquee without undoing its DOM ownership
- confidence: sure

## Seeking to a past hover uses the current pointer position for the halo
- where: site/src/live/logo.ts:179 (playLogo / start)
- scenario: Hover the left edge of the logo, move to the right edge, then seek back into the left-edge hover in the panel. The halo weight callback reads the same mutable pointer object, now at the right edge, when the historical pose is drawn. The seek should restore the illuminated dots from the earlier frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: pointer coordinates bypass the recorded mix inputs
- confidence: sure

## A second rebuild can remove the last painted canvas before its successor paints
- where: site/src/live/logo.ts:340 (playLogo / rebuild)
- scenario: Change theme or swap Home's clock twice before a replacement receives its first animation frame. The second rebuild calls the pending retirement immediately, removing the only canvas that has drawn. The remaining canvases are unpainted and the rail still considers the logo lit, so its fallback is hidden until a replacement finally draws.
- evidence: read
- severity: low
- fix:
- size: function
- cause: superseding a pending replacement retires the visible predecessor
- confidence: sure

## Stopping from the draw callback can restart the stopped logo
- where: site/src/live/logo.ts:259 (playLogo / frame)
- scenario: A caller stops a one-shot logo from its onDraw callback while its first frame qualifies for a nap. Teardown stops the loop and destroys the sign. The frame resumes after the callback and can schedule a timer on this destroyed instance. When the timer fires, go registers a new loop even though the caller has stopped the logo.
- evidence: read
- severity: low
- fix:
- size: function
- cause: frame proceeds into sleep scheduling after a reentrant teardown
- confidence: likely

## Files read

site/src/live/logo-rest.ts
site/src/live/logo.ts
site/src/live/sign.ts

<!-- done: 11 findings, files read: 3 -->
