## A paused demo cannot advance its blur fade
- where: site/src/live/settle.ts:55 (fadeToRest)
- scenario: Drag Threshold Wipe's scrubber, which sets the transport's rate to zero, and switch windows. The settle schedules the fade on the stationary transport, so every blur frame draws the same weight until the wall-clock cutoff. The demo stops with the image still fully visible instead of fading to rest.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts
- size: design
- cause: fade envelope runs on a paused clock
- confidence: sure

## Reduced-motion mode still animates the logo's pointer halo
- where: site/src/live/logo.ts:169 (lit)
- scenario: With reduced motion enabled, move the pointer onto or across the wordmark. The standing program and disabled rainbow still leave the halo enabled. Its owner slews up over 150 ms, the light follows the pointer, and it slews down over 500 ms on departure. Switching the preference on while hovering likewise leaves that layer active.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reduced-motion gate omits the halo
- confidence: sure

## Resizing a window after the logo settles on blur can erase the mark
- where: site/src/live/logo.ts:228 (start)
- scenario: Leave the site visible in an unfocused window until the blur settle stops drawing, then resize that window without activating it. Bree resizes the canvas backing store, clearing the last frame. The observer skips the redraw because halt still holds a stop function from the focus-paused loop. The live canvas stays blank until focus returns.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stop handle doubles as the running-state check
- confidence: sure

## The logo's rebuilt program starts partway through its first pass
- where: site/src/live/logo.ts:112 (start)
- scenario: Change the color scheme after the page has been open for over 14 seconds. Bree queues the standing scene and the subsequent scenes before the new mix's first sync. The program voices are timed from zero, so the first sync at the page's current frame timestamp skips the opening stand. Bree's pass readout anchors to the first sync, so the idle check also reads a different scene than the one actually on the board. The hue cue has the same zero-based start, so its saved phase also picks up the elapsed page time on rebuild.
- evidence: read
- severity: medium
- fix: site/vendor/bree/marquee.ts
- size: function
- cause: program cued before its mix has a frame timestamp
- confidence: sure

## The panel cannot seek the logo mix
- where: site/src/live/logo.ts:112 (start)
- scenario: Open the site with ?panel and select the named logo mix. The marquee-created mix has no history or tape, so the panel cannot seek the wordmark. CLAUDE.md requires demo mixes to have history for panel scrubbing.
- evidence: read
- severity: medium
- fix: site/vendor/bree/marquee-api.ts, site/vendor/bree/marquee.ts
- size: function
- cause: marquee options provide no way to configure mix history
- confidence: sure

## The logo skips mix syncs on frames it does not paint
- where: site/src/live/logo.ts:199 (frame)
- scenario: On a 60 Hz display the RAF loop calls the logo each frame, but the 30 FPS paint guard returns before Bree's ticker callback, which is the only place the logo mix syncs. CLAUDE.md requires sync on every frame. An admitted draw advances the mix over the skipped frames all at once.
- evidence: read
- severity: low
- fix: site/vendor/bree/marquee-api.ts, site/vendor/bree/marquee.ts
- size: design
- cause: painting and clock sync share the throttled callback
- confidence: sure

## Panel seeks leave a held demo's display stale
- where: site/src/live/loop.ts:153 (change)
- scenario: On Get Started, let the DOM dots animate, pause them with the stage control, then seek their mix in the debug panel. Holding cancels the RAF and removes the wake listeners, with no repaint on seek. The dots keep their old transforms until the stage resumes, even though the mix has moved. The canvas example has the same behavior.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: held loop has no seek-driven repaint
- confidence: sure

## The reduced-motion wordmark can blink between standing passes
- where: site/src/live/logo.ts:44 (program)
- scenario: Leave the page focused with reduced motion enabled and the pointer away from the wordmark. The standing-only scene still has a finite 14-second hold. On the frame that ends the pass, Bree syncs and draws after the scene retires. The pass completion promise only schedules its replacement for the next frame, leaving a blank frame between two identical standing poses.
- evidence: read
- severity: medium
- fix: site/vendor/bree/marquee.ts
- size: function
- cause: finite standing program restarts one frame after retirement
- confidence: sure

## The logo advances past the hue phase supplied by the home explainer
- where: site/src/live/logo.ts:211 (frame)
- scenario: Pause the Home explainer with Tint still on. Its steering callback keeps supplying the same elapsed value. The logo seeks its hue voice to that value on the previous logo frame's mix time, then invokes Bree's ticker. Bree syncs to the new timestamp before it draws, advancing the hue by the time since the last draw. The painted phase leads the requested phase and varies when frame intervals vary.
- evidence: read
- severity: low
- fix: site/vendor/bree/marquee-api.ts, site/vendor/bree/marquee.ts
- size: function
- cause: steering seek applied before the drawing frame sync
- confidence: sure

## Resizing the starter canvas leaves its swell at the old pointer position
- where: site/src/live/start/field.ts:39 (move)
- scenario: Keep the pointer over the canvas while changing its width with browser zoom or by opening a docked panel. The next frame fits the dots to the new width, but the swell still uses normalized coordinates calculated against the old bounding box until a pointer event arrives. It grows dots away from the pointer.
- evidence: read
- severity: low
- fix:
- size: function
- cause: cached pointer coordinates depend on the previous canvas size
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

<!-- done: 10 findings, files read: 10 -->
