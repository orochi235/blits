## Blurring an idle demo can consume the time it spent asleep
- where: site/src/live/loop.ts:174 (loop)
- scenario: Let the Status lights demo finish its replies and sleep, then switch windows much later. Blur clears `asleep` and starts a settling frame without rebasing. The first sync advances mix time across the entire idle gap, potentially aging the recorded replies out of the seekable history. The sleeping interval should come off the clock just as it does when an input wakes the demo.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: blur bypasses the wake path’s rebase
- confidence: sure

## Pausing before the first animation frame can leave the stage unpainted
- where: site/src/live/loop.ts:180 (loop)
- scenario: Pause a focused demo after setup registers its first animation frame and before that frame runs. The hold cancels the only frame, `shown` stays false, and seeks and input cannot paint the setup pose while held. Starting with the exact same hold already set draws the setup pose once. Both orders should show the paused demo.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the hold cancels initial paint along with playback
- confidence: sure

## A preview replaced during focus recovery can stay dim on later replay
- where: site/src/live/settle.ts:40 (fadeToRest)
- scenario: In Threshold wipe, let the demo settle on blur, return to the window, and choose a different threshold map while gain is still rising and the transport is playing. The old preview can still be reached by a panel seek, but only the new preview receives the remaining rise frames. Once the ramp ends, seek back to the old preview. It returns at the partial gain it had when replaced, although the recovered demo should draw it at full gain.
- evidence: read
- severity: medium
- fix: site/src/live/loop.ts
- size: design
- cause: host gain survives history and the ramp only updates the current preview
- confidence: sure

## Two play toggles during a panel hold collapse into one pause
- where: site/src/live/play.ts:41 (toggle)
- scenario: Hold the running Stack order demo in the debug panel and click the demo's own Pause button twice before freeing the hold. The transport defers both rate writes, so both clicks read the same running rate and queue a pause. On release the demo pauses, although two toggles should cancel out. The control should either reflect deferred intent or be disabled during the hold.
- evidence: read
- severity: low
- fix: site/src/live/examples/stack-order.ts, site/src/live/examples/light-board.ts, site/src/live/examples/white-balance.ts, site/src/live/examples/threshold-wipe.ts, site/src/live/examples/blend-modes.ts, site/src/live/examples/number-rules.ts
- size: design
- cause: decisions based on the committed rate while rate writes are deferred
- confidence: sure

## Resizing the starter canvas leaves the halo at the old pointer position
- where: site/src/live/start/field.ts:41 (field)
- scenario: Keep the pointer inside the Get started canvas while changing the browser width with the keyboard or devtools, so the canvas resizes without a scroll or pointer movement. Drawing uses the new width, but the halo still uses the pointer coordinates normalized against the old bounds. The enlarged dots should follow the stationary pointer in the resized grid.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointer coordinates are remapped on scroll and pointer events but never on resizing
- confidence: sure

## The starter DOM demo wires its pop input outside the demo lifecycle
- where: site/src/live/start-dom.ts:56 (run)
- scenario: Click a dot while the starter is held. The standalone click listener cues the pop directly and depends on a later clock wake to paint, bypassing the required `d.on` input path that paints after the handler, even while paused. The published Get started listing teaches this bypass.
- evidence: read
- severity: low
- fix:
- size: function
- cause: manual input registration bypasses the demo input wrapper
- confidence: sure

## The starter canvas wires its pointer input outside the demo lifecycle
- where: site/src/live/start/field.ts:68 (field)
- scenario: With ordinary motion enabled, pause the Get started canvas while the ripple is running and move the pointer across it. The field calls `near.touch()`, but the mix was active when the stage was held and never subscribed as an inert sleeper. The signal change does not wake it and the halo stays where it was. The required `d.on` path would repaint after the pointer input.
- evidence: read
- severity: low
- fix: site/src/live/start-canvas.ts
- size: function
- cause: the canvas helper owns browser input instead of receiving the demo input wrapper
- confidence: sure

## Freeing the panel hold can restart a sequence whose stage is still paused
- where: site/src/live/loop.ts:141 (stand)
- scenario: Pause the Sequence stage, hold it in the debug panel, step past the end of the sequence, then free the panel hold while leaving the stage paused. Freeing wakes the mix and the loop calls the playback callback at its old timestamp. That callback still executes its end-of-sequence seek, jumping the paused stage back to the start. The panel's final position should stay visible until the stage resumes.
- evidence: read
- severity: medium
- fix: site/src/live/examples/sequence.ts
- size: function
- cause: a repaint on wake invokes playback control while held
- confidence: sure

## Files read

site/src/live/handoff.ts
site/src/live/loop.ts
site/src/live/play.ts
site/src/live/settle.ts
site/src/live/start-canvas.ts
site/src/live/start-dom.ts
site/src/live/start/field.ts
site/src/live/start/row.ts
site/src/live/test-clock.ts

<!-- done: 8 findings, files read: 9 -->
