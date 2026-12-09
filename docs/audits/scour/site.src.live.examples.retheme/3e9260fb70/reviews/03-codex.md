## Inks leaves its swatch grid behind on teardown
- where: site/src/live/examples/inks.ts:37 (demo setup)
- scenario: Start the demo on a root, call the returned stop function, and start it again on the same root → the old grid remains frozen alongside the new swatches. Stopping should remove the grid the demo appended.
- evidence: read
- severity: low
- size: line
- cause: grid removal never registered
- confidence: sure

## Retheme leaves its dashboard and inactive controls behind on teardown
- where: site/src/live/examples/retheme.ts:112 (demo setup)
- scenario: Start the demo on a root, call the returned stop function, and start it again on the same root → the old dashboard and buttons remain alongside the new dashboard, with their listeners removed. Stopping should remove the wrapper the demo appended.
- evidence: read
- severity: low
- size: line
- cause: wrapper removal never registered
- confidence: sure

## Cycle distorts its authored hue before it reaches the dashboard
- where: site/src/live/examples/retheme.ts:38 (cycle)
- scenario: Let Cycle reach its halfway point → the patch supplies OKLab [0.5, -0.15, 0, 1], which has a negative linear sRGB red component. The ordered color channel clamps that component before hue() extracts the layer's hue, so the dashboard gets the hue of the clipped color instead of the authored 180° hue. The source should stay within gamut so the hue follows the authored circle.
- evidence: read
- severity: low
- size: line
- cause: out-of-gamut cycle source
- confidence: sure

## Re-enabling Disabled mid-fade stalls the desaturation transition
- where: site/src/live/examples/retheme.ts:174 (Disabled click handler)
- scenario: Turn Disabled on, wait for full desaturation, turn it off, then turn it on again halfway through the 500 ms fade. The first mute keeps fading out at the same speed the new mute fades in, so their combined coverage stays around 50% for the next 250 ms. The button is already pressed, but the dashboard only starts moving back toward gray when the first mute reaches zero.
- evidence: read
- severity: low
- size: function
- cause: the outgoing mute fade is never retargeted
- confidence: sure

## Panel seeks leave all four demos visually frozen while the stage is paused
- where: site/src/live/examples/retheme.ts:191 (demo frame)
- scenario: Let Retheme cycle long enough to build history, click the stage's Pause button, then seek to an earlier hue in the debug panel. The transport seeks, but the dashboard and pressed indicators stay at the old frame because the stage cancels animation frames and the example only redraws inside its frame callback. The same sequence leaves Inks, Reveal, and Glow at their old poses when seeking to a different swatch, letter, or hover state. Seeking should draw the restored pose while the stage stays paused.
- evidence: read
- severity: medium
- fix: site/src/live/examples/glow.ts, site/src/live/examples/inks.ts, site/src/live/examples/reveal.ts
- size: function
- cause: drawing is only registered with the animation loop
- confidence: sure

## Files read
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts

<!-- done: 5 findings, files read: 4 -->
