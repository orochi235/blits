## The logo's idle deadline runs on a separate wall clock
- where: site/src/live/logo.ts:198 (frame)
- scenario: Leave the page alone while the sign is standing and its mix is paused in the debug panel. Wall time alone parks the drawing loop after 30 seconds, although the mix's clock has not advanced. The repository requires the mix to own the demo's time.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: separate wall-clock deadline
- confidence: sure

## The site's logo mix has no history for the debug panel
- where: site/src/live/logo.ts:112 (start)
- scenario: Open the site with the debug panel and select the named logo mix after it has played. Bree creates the mix with a name and engine but no history option, and the logo has no separate transport supplying history. The panel cannot seek back through the logo as the repository requires of demos.
- evidence: read
- severity: medium
- fix: site/vendor/bree/marquee-api.ts, site/vendor/bree/marquee.ts
- size: design
- cause: marquee construction never supplies mix history
- confidence: sure

## Logo hue steering seeks to the requested phase one frame too early
- where: site/src/live/logo.ts:212 (frame)
- scenario: Let the Home swatch steer the logo during ordinary playback. The logo seeks its hue voice to the swatch's sampled elapsed time at the logo's previous mix timestamp, then the marquee ticker syncs and advances the hue voice again before painting. The rendered logo reads the requested phase plus the elapsed time since its previous draw, rather than the phase supplied by the swatch.
- evidence: read
- severity: low
- fix: site/vendor/bree/marquee.ts
- size: function
- cause: voice seek runs before the marquee sync
- confidence: sure

## Resizing after a blur settle can clear the logo until focus returns
- where: site/src/live/logo.ts:228 (start)
- scenario: Let the logo finish settling after the page loses focus, then resize that browser window or move it to a screen with another pixel ratio while the page remains unfocused. Bree fits the canvas by rewriting its bitmap dimensions. The mutation handler sees a non-null loop cleanup and assumes frames are still coming, although the focus loop has parked. The logo should repaint the settled pose after the bitmap is cleared.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: registered loop is mistaken for an actively drawing loop
- confidence: sure

## An idle logo skips its fade when the browser loses focus
- where: site/src/live/logo.ts:206 (frame)
- scenario: Leave the page untouched until the logo parks on its lit standing scene, then switch to another window while keeping the site visible. Parking called the loop's teardown, including removal of its blur listener. The standing image stays lit in the unfocused window, although the logo is supposed to fade to rest on blur and rise again on focus.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: idle parking tears down focus handling
- confidence: sure

## Demo failure removes content owned by the host
- where: site/src/live/demo.ts:78 (demo)
- scenario: Run the canvas starter in a root that already contains a caption, as the starter tests do for successful runs, on a browser that refuses the 2D canvas context. The setup throws before it adds a canvas. The generic error handler calls failDemo, which replaces all of the root's children and leaves the caption gone even after teardown. Only the demo's registered work and the error message should belong to its lifecycle.
- evidence: read
- severity: medium
- fix: site/src/live/failure.ts
- size: function
- cause: error rendering replaces the whole host subtree
- confidence: sure

## The Getting Started examples import a package the installation step omits
- where: site/src/live/start-dom.ts:2 (run)
- scenario: In a fresh app, follow the Get Started page's npm install command and copy the DOM or canvas listing with its local helpers. Both starter entry points import createHistory from @weasel-js/history, which is not installed by the command or supplied as a runtime dependency of blits. The example fails module resolution until that package is installed separately.
- evidence: read
- severity: medium
- fix: site/src/pages/start.mdx
- size: line
- cause: installation instructions list only blits
- confidence: sure

## Pausing the sweep prevents the blur fade
- where: site/src/live/settle.ts:47 (fadeToRest)
- scenario: In Threshold Wipe, move the scrubber or press its Pause button, then switch windows. The sweep's transport stays at rate zero. The blur fade is scheduled over 400 ms of mix time and never progresses, while the wall-clock cutoff stops the remaining frames. The visible sweep stays at full strength instead of fading to rest at its scrubbed position.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts
- size: design
- cause: blur fade runs on a paused playback clock
- confidence: sure

## The canvas halo stays on the old dots when the page scrolls under the pointer
- where: site/src/live/start/field.ts:39 (move)
- scenario: Keep the mouse stationary over the starter canvas and scroll down a little with the wheel so the pointer remains inside the canvas. The canvas's viewport position changes, but its stored normalized pointer position only changes on pointermove or pointerleave. The running demo still swells the old row of dots until the mouse moves.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: pointer coordinates are cached in canvas space across layout changes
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

<!-- done: 9 findings, files read: 10 -->
