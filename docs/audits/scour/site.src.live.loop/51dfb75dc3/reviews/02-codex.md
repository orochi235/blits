## The logo has no seek history for the debug panel
- where: site/src/live/logo.ts:112 (playLogo)
- scenario: Open the site with the debug panel and try to scrub the logo back after it moves. The marquee's named mix is created without history or a tape, so its recorded run is unavailable to seek.
- evidence: read
- severity: medium
- fix: site/vendor/bree/marquee.ts, site/vendor/bree/marquee-api.ts
- size: function
- cause: marquee construction omits mix history
- confidence: sure

## Changing reduced motion cannot update an idle logo
- where: site/src/live/logo.ts:134 (playLogo)
- scenario: Let the sign stop at a standing scene with its hue visible, then turn on reduced motion through the OS. The handler restarts the program and zeros the hue weight, but the old colored bitmap remains until a separate wake event comes in because the media change never schedules a draw.
- evidence: read
- severity: medium
- fix: site/src/live/logo.ts
- size: function
- cause: media changes bypass the idle wake path
- confidence: sure

## The logo stops following a live tint after the input timeout
- where: site/src/live/logo.ts:198 (playLogo)
- scenario: Leave the home page focused with the Tint voice playing and stop providing input. Once the logo idles in scene zero, the swatches keep cycling while the logo stops applying their phase, so the colors drift apart until another input wakes it.
- evidence: read
- severity: medium
- fix: site/src/live/logo.ts
- size: line
- cause: idle condition ignores active hue steering
- confidence: sure

## The logo's idle stop can strand voices halfway through their blur fade
- where: site/src/live/logo.ts:198 (playLogo)
- scenario: While the logo is standing, blur the window just before the 30-second idle threshold. If a settling frame advances its fade before the threshold and the next drawable frame crosses it, that frame destroys the loop and discards its rise callback. The next focus starts a fresh loop on the same mix, leaving the old program, halo owner, and hue to finish fading out instead of rising.
- evidence: read
- severity: medium
- fix: site/src/live/logo.ts, site/src/live/loop.ts
- size: function
- cause: idle shutdown discards the active settle
- confidence: sure

## Blurring before the first sync can break the settling loop
- where: site/src/live/settle.ts:44 (fadeToRest)
- scenario: Start the logo or a transport-backed demo while focused, then blur before its first animation frame. The unset mix time is NaN, so the deadline stays NaN. When the first settling frame syncs the clock and starts a voice, over() passes a NaN duration to fade(), which throws and leaves the loop without a pending frame.
- evidence: read
- severity: medium
- fix: site/src/live/settle.ts
- size: function
- cause: deadline initialized from an unsynced clock
- confidence: sure

## The idle logo can go blank on a pixel-ratio change
- where: site/src/live/logo.ts:198 (playLogo)
- scenario: After the logo goes idle, change the device pixel ratio without a pointer or keyboard event on the page. Bree's resolution listener resizes the backing canvas and resets the bitmap. The logo stopped drawing and never wakes for that event, while the rail still hides the fallback because the sign is marked lit.
- evidence: read
- severity: medium
- fix: site/src/live/logo.ts, site/vendor/bree/marquee-api.ts
- size: function
- cause: backing-buffer reset has no draw wakeup
- confidence: sure

## The reduced-motion logo still runs an animated rainbow on focus and hover
- where: site/src/live/logo.ts:167 (playLogo)
- scenario: Enable reduced motion and tab to the logo link or point at it. The standing program and hue voice respect the preference, but the independently looping rainbow is enabled at full weight, so the logo continues cycling colors while the link stays focused or hovered.
- evidence: read
- severity: medium
- fix: site/src/live/logo.ts
- size: function
- cause: interaction layer ignores the motion preference
- confidence: sure

## Turning the rainbow off during a blur fade can leave it running indefinitely
- where: site/src/live/logo.ts:168 (playLogo)
- scenario: Hover the logo, blur the window, and leave the logo while the page is still unfocused. Bree asks the rainbow voice to fade out immediately and forgets the handle, but blits ignores a fade on an already fading voice. On window focus the settle rises that now-untracked rainbow, and subsequent pointer leaves can no longer turn it off.
- evidence: read
- severity: medium
- fix: site/src/live/logo.ts, site/vendor/bree/layers.ts
- size: function
- cause: layer disable loses a handle still eligible to rise
- confidence: sure

## The logo runs a separate host-time schedule for stopping its animation
- where: site/src/live/logo.ts:188 (playLogo)
- scenario: Leave the page idle while changing the mix clock through the debug panel. The sign's frame gate and stop deadline still count independent host timestamps, and skipped frames never sync the mix. The host-side IDLE check also shuts the sign off independently of the mix's play controls, contrary to the site rule that the mix owns demo time and every frame syncs it.
- evidence: read
- severity: low
- fix: site/src/live/logo.ts
- size: design
- cause: frame and idle scheduling outside the mix
- confidence: sure

## Composing demo options with a transport can throw on inherited history
- where: site/src/live/demo.ts:40 (demo)
- scenario: Build standalone options with d.options('preview'), then reuse those options in d.options('preview on transport', { ...standalone, transport: show }). The helper promises that the transport supplies history, but spreads standalone.history into the result, and mix() rejects the resulting transport-plus-history options.
- evidence: read
- severity: low
- fix: site/src/live/demo.ts
- size: line
- cause: options spread restores transport-incompatible history
- confidence: sure

## Play resumes at an unrelated speed after seeking to an earlier pause
- where: site/src/live/play.ts:25 (toggle)
- scenario: Pause at rate 2, later pause at rate 1, then use the panel to seek back to the first paused state. The transport restores the earlier pause and the button correctly says Play, but pressing Play resumes at 1 because the saved speed belongs to the later pause.
- evidence: read
- severity: low
- fix: site/src/live/play.ts
- size: design
- cause: resume speed is held outside seek history
- confidence: sure

## An accelerating clock can retire voices before the loop stops settling
- where: site/src/live/settle.ts:52 (fadeToRest)
- scenario: Blur while the clock is ramping up. If a stalled frame lands in the remaining fade window at the current rate but crosses its end under the integrated ramp, ends() allows the sync. The sync retires the faded voices before over() can stop it, and focus cannot bring them back.
- evidence: read
- severity: medium
- fix: site/src/live/settle.ts
- size: function
- cause: fade cutoff extrapolates the instant rate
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

<!-- done: 12 findings, files read: 10 -->
