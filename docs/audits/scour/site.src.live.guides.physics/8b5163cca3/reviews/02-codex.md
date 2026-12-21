## The patch-library demo leaves its rig mounted during teardown
- where: site/src/live/guides/patch-library.ts:90 (demo setup)
- scenario: Stop the demo and mount it again into the same root → the original lamps, buttons, and readouts remain as a second, inert rig. Stopping should remove the DOM this instance appended.
- evidence: read
- severity: low
- size: line
- cause: missing rig removal callback
- confidence: sure

## The patch checker keeps showing results for a flicker that has not been cued yet
- where: site/src/live/guides/patch-library.ts:198 (paint)
- scenario: Enable a fault, then seek in the panel to before the initial flicker cue → the buttons clear because there is no current flicker, but the checker still shows the future fault report. The readout should clear when there is no current result.
- evidence: read
- severity: low
- size: line
- cause: the no-current-voice path skips the readout update
- confidence: sure

## Hover highlights stay at the old location when the page scrolls
- where: site/src/live/guides/patch-library.ts:125 (measure registration)
- scenario: Hold the mouse still over the lamps and scroll slightly so it remains inside the stage → the stage moves under the pointer without resizing, but the recorded pointer stays at the old stage-relative position until the mouse moves again. The glow should follow the actual pointer-to-lamp distance.
- evidence: read
- severity: low
- size: function
- cause: geometry refresh only follows pointer and resize events
- confidence: sure

## The type-in exposes the unrevealed report text to screen readers
- where: site/src/live/guides/in-order.ts:46 (typed)
- scenario: Read the heading or report with a screen reader before the text finishes typing, or after scrubbing backward → the invisible suffix remains in the accessibility tree, so the full report is already exposed. The unrevealed suffix should reserve layout space without contributing to the accessible text.
- evidence: read
- severity: low
- size: line
- cause: the unrevealed suffix only uses visual opacity
- confidence: sure

## The physics tidy transition depends on running the site frame callbacks
- where: site/src/live/guides/physics.ts:108 (syncTidy)
- scenario: Cue Tidy and inspect the future pose through the panel before the next demo frame → the mix has the tidy command but its crossfade signal still reads the old level until the demo calls syncTidy. Advancing the mix from that command should drive the weight through blits, including when the mix is read independently of the demo. The demo also writes the signal during paint, which CLAUDE.md reserves for reading and drawing.
- evidence: read
- severity: medium
- size: design
- cause: the transition's input is copied from mix state by frame callbacks
- confidence: likely

## Physics skips the required blur settle
- where: site/src/live/guides/physics.ts:167 (demo frame options)
- scenario: Switch to another window while a gust is active → the loop suspends physics immediately at its current pose instead of using the 400 ms blur settle required for site demos by CLAUDE.md.
- evidence: read
- severity: low
- size: design
- cause: the demo disables the loop's settle
- confidence: sure

## Status text stays in the present while the lamps replay the past
- where: site/src/live/guides/status-lights.ts:142 (query-cache subscription)
- scenario: Wait for builds to succeed, then use the panel to seek back to the in-progress fetch → the taped light returns to its earlier busy pose while the row still says `success, idle`. The text should report the status at the same point as the light, including for readers who rely on text instead of color.
- evidence: read
- severity: medium
- size: design
- cause: text is written from the live cache and never read back from mix history
- confidence: sure

## Tearing down the status demo can overwrite another client's offline state
- where: site/src/live/guides/status-lights.ts:167 (online cleanup)
- scenario: Mount the demo while the shared TanStack online manager has an explicit offline override, press Offline to toggle it, then unmount while the browser still reports online → the manager is forced online and other mounted clients can resume their paused work. Teardown should preserve the state owned by other clients.
- evidence: read
- severity: low
- size: design
- cause: a demo-local control writes a shared online manager and cleanup substitutes browser state
- confidence: sure

## Files read
site/src/live/guides/debugging.ts
site/src/live/guides/in-order.ts
site/src/live/guides/patch-library.ts
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/status-lights.ts

<!-- done: 8 findings, files read: 6 -->
