## An inert clock stops the focus recovery fade partway through
- where: site/src/live/loop.ts:160 (tick)
- scenario: Pause Threshold Wipe with its Play/Pause control, switch windows long enough for the blur fade to finish, then switch back. The recovery frame starts raising gain, sync clears the gain write's stirred flag, and the rate-zero transport can immediately doze. The preview stays faded until another wake instead of returning to full gain.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: sleep check ignores an unfinished rise
- confidence: sure

## A demo started in an unfocused window never settles
- where: site/src/live/loop.ts:164 (loop)
- scenario: Open Get Started in a background tab or let its visible demo finish loading after another window takes focus. With away already true and no later blur transition, the initial request draws the canvas at full gain once and schedules nothing else. A focus-sensitive demo should be at rest while away and rise on first focus.
- evidence: read
- severity: low
- fix:
- size: function
- cause: initial away state skips the focus settle
- confidence: sure

## A settle can leave a preview at reduced gain after seeking back to it
- where: site/src/live/settle.ts:40 (fadeToRest)
- scenario: In Threshold Wipe, start a blur settle on one preview and use the debugger to seek across a recorded choice while the ramp is active. Once paint switches the current pick, subsequent gain writes and clear affect only the newly selected mix. The prior preview remains in history with its partially reduced host gain. After focus recovery finishes, seeking back to that preview brings back its stale attenuation.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ramp forgets mixes it has already attenuated
- confidence: likely

## Resizing the canvas leaves the halo at stale pointer coordinates
- where: site/src/live/start/field.ts:68 (field)
- scenario: With the pointer stationary over the Get Started canvas, resize the page using the keyboard so the grid shifts under the pointer while it stays inside the canvas. The next paint uses the new canvas width but the pointer normalization still uses the old bounds until a move or scroll. The wrong dots swell.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pointer placement is not invalidated by canvas resize
- confidence: sure

## The sweep control defers pause but applies the seek during a debugger hold
- where: site/src/live/play.ts:68 (scrubbed)
- scenario: In Threshold Wipe, hold the transport in the panel and seek to a point with recorded calls ahead. The demo slider remains enabled. Dragging it queues the transport's rate-zero write until the panel frees the hold, but applies the voice seek immediately and off the tape. A subsequent panel seek loses the slider edit, and freeing the hold still pauses the demo. The control should avoid this split operation while the panel owns the clock.
- evidence: read
- severity: medium
- fix: site/src/live/play.ts, site/src/live/examples/threshold-wipe.ts, site/src/live/examples/number-rules.ts, site/src/live/examples/blend-modes.ts
- size: design
- cause: sweep controls ignore the debugger hold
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

<!-- done: 5 findings, files read: 9 -->
