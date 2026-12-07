## The logo cannot seek from the debug panel
- where: site/src/live/logo.ts:112 (playLogo)
- scenario: Open the site with the debug panel and try to seek the logo mix. The marquee constructs the mix without history or a tape, so it cannot replay the logo at an earlier time as required by CLAUDE.md.
- evidence: read
- severity: medium
- fix: site/vendor/bree/marquee.ts, site/vendor/bree/marquee-api.ts
- size: function
- cause: marquee mix has no history option
- confidence: sure

## The logo estimates inactivity on a second clock
- where: site/src/live/logo.ts:189 (playLogo)
- scenario: Pause the logo's mix in the panel and leave the tab focused for 30 seconds during a standing scene. The idle threshold still elapses on performance.now() and shuts down the frame driver despite the logo clock standing still. CLAUDE.md requires the mix to be the demo's clock.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: separate wall-clock idle timer
- confidence: sure

## Reduced-motion changes can leave the idle logo displaying its old pose
- where: site/src/live/logo.ts:134 (playLogo)
- scenario: Leave the logo idle until its loop stops, then enable reduced motion through the operating system without interacting with the page. The listener restarts the program and zeros the hue weight but requests no frame, leaving the old colored bitmap visible until unrelated input.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: media-query changes do not wake the frame driver
- confidence: sure

## Holding and releasing a demo inside its frame queues two callbacks
- where: site/src/live/loop.ts:138 (loop)
- scenario: A running frame synchronously holds the root and releases it again, for example from a control callback it invokes. The release queues a tick, and the outer tick queues another after frame returns. Only the last ID is retained, so stopping can leave a callback that still draws once.
- evidence: read
- severity: low
- fix:
- size: function
- cause: frame and resume both schedule the next tick
- confidence: sure

## Blurring before the first sync can throw during settling
- where: site/src/live/settle.ts:66 (fadeToRest)
- scenario: Switch windows after a focused logo starts but before its first animation frame. The initial mix time is NaN, so the settle deadline is NaN. The first frame starts the pending voices, then the post-frame settle attempts fade({ over: NaN }) on them. Blits throws a RangeError and the tick never reaches its reschedule.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fade deadline derived from an unsynced mix
- confidence: sure

## A stalled frame can retire voices the blur fade meant to preserve
- where: site/src/live/settle.ts:48 (fadeToRest)
- scenario: A demo syncs at frame time 100, blurs at timeline time 180 and next draws at 510. The fade is stamped at the mix time from frame 100, but ends() counts only 330 ms because it uses the blur timestamp as the sync timestamp. The draw advances 410 ms at rate 1, retiring the 400 ms fades, and focus can no longer revive those voices.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts
- size: function
- cause: blur time substituted for last sync time
- confidence: sure

## Stopping a loop during blur leaves its mix fading
- where: site/src/live/loop.ts:159 (loop)
- scenario: Blur a running demo, stop its settling loop, and start another loop with the same mix. The original stop discards the only path back to rise(), so once the replacement loop syncs, the original voices finish fading and disappear instead of resuming.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: teardown abandons the reversible fade
- confidence: sure

## The logo can discard a focus fade when it goes idle
- where: site/src/live/logo.ts:198 (playLogo)
- scenario: Blur the page just before the 30-second idle threshold while the logo is in its standing scene. A settling frame can cross the threshold and stop the loop with the fade in progress. Focus creates a fresh loop with no reference to the old settle, allowing the program and hue voices to retire from the abandoned fade.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts
- size: function
- cause: idle shutdown tears down a settling loop
- confidence: sure

## Reduced motion leaves the logo's animated hover and focus effects active
- where: site/src/live/logo.ts:167 (playLogo)
- scenario: Enable reduced motion and tab to the logo or hover it. The program and base hue respect the preference, but focusing still starts Bree's looping rainbow and hovering still enables the slewed halo. Changing the preference while focused leaves those effects enabled too.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: interaction effects bypass the motion preference
- confidence: sure

## The play button restores stale speed after a panel pause
- where: site/src/live/play.ts:26 (toggle)
- scenario: Start at rate 1, set rate to 0.5 from the debug panel, let the demo draw, and pause from the panel. The demo button relabels to Play, but clicking it restores 1 instead of the last running speed of 0.5. A seek that restores a paused rate can take the same path.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: speed is remembered only on local pause
- confidence: sure

## A refused 2D context leaves the canvas demo running blank
- where: site/src/live/start/field.ts:22 (field)
- scenario: A browser refuses to allocate a 2D canvas context. The stage returns normally and both drawing operations no-op, while the demo still syncs a looping mix and probes 480 dots each frame. The visitor sees an empty stage with working controls and no failure message.
- evidence: read
- severity: medium
- fix: site/src/live/start-canvas.ts
- size: function
- cause: missing drawing context treated as successful setup
- confidence: sure

## Stopping the canvas example directly leaves active pointer handlers
- where: site/src/live/start-canvas.ts:56 (run)
- scenario: Run the Get Started canvas code in a host that retains its root after calling the returned stop function. The canvas stays in the root and its pointer handlers still invoke the registered near.touch callback after the mix and loop stop. Running again appends a second canvas and leaves the old handlers attached.
- evidence: read
- severity: low
- fix: site/src/live/start/field.ts
- size: function
- cause: stage has no teardown
- confidence: sure

## Stopping the DOM example directly leaves its old row of buttons
- where: site/src/live/start-dom.ts:68 (run)
- scenario: Start, stop, and run the example again in the same root outside the site's Live wrapper. row() appends a second set of nine buttons, leaving the old buttons keyboard-focusable and visually present but unable to trigger a pop.
- evidence: read
- severity: low
- fix: site/src/live/start/row.ts
- size: line
- cause: teardown does not remove the generated row
- confidence: sure

## The logo can revive a rainbow that was switched off during blur
- where: site/src/live/logo.ts:168 (playLogo)
- scenario: Hover the logo, switch focus to another window, then move the pointer off the logo while it is settling. The layer's off path calls fade({ over: 0 }) on a voice that is already fading, which Blits ignores, and clears its handle. On focus, the settle revives that same voice even though the link is neither hovered nor focused. Bree no longer has the handle it would need to turn it off.
- evidence: read
- severity: medium
- fix: site/vendor/bree/layers.ts, site/src/live/settle.ts
- size: function
- cause: layer off drops a handle still retained by the settle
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
