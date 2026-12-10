## Tidy rows leave a column empty at widths where it fits exactly
- where: site/src/live/guides/physics-spots.ts:17 (spotsFor)
- scenario: At a 164 px canvas width the guide passes width 4.1 and half 0.3. Six boxes and five 0.1 m gaps fit in 4.1 m, but the quotient rounds to 5.999999999999999 before flooring, so twelve boxes go into three rows instead of two.
- evidence: read
- severity: low
- fix:
- size: line
- cause: flooring a rounded pitch quotient
- confidence: sure

## Physics replay restores the Tidy label and weight from different sources
- where: site/src/live/guides/physics.ts:103 (Tidy click handler)
- scenario: Click Tidy, wait for the crossfade, then seek with the panel to before the click and start a new branch by gusting the canvas. The marker disappears on rewind and its label reads Tidy, but the external level still holds 1. Recorded samples can reproduce the old pose during replay, but new live frames read 1 and tidy the boxes despite the off marker. The next Tidy click also writes 1, so it cannot start the intended crossfade from physics.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: command is taped but its live weight target is independent
- confidence: sure

## The temporary blur fade changes what the Tidy button says
- where: site/src/live/guides/physics.ts:97 (tidy)
- scenario: After tidying, move focus to another window while the page remains visible. The loop's blur settling fades all live voices including the marker, so the last settling frame leaves the button labeled Tidy until focus returns, even though no Let go command occurred and the tidy target is still on.
- evidence: read
- severity: low
- fix:
- size: function
- cause: inferring command state from a fade also used for focus settling
- confidence: sure

## Keyboard users cannot trigger a gust
- where: site/src/live/guides/physics.ts:105 (demo setup)
- scenario: Tab through the physics demo and press Enter or Space to try its main interaction. Tidy and the stage controls have buttons, but the gust is available only through a click on an unfocusable canvas, so the keyboard cannot send the same push.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pointer-only canvas control
- confidence: sure

## Panel seeks leave both demos showing the old pose while the stage is paused
- where: site/src/live/guides/physics.ts:110 (animation frame registration)
- scenario: Let either guide run, click its stage Pause button, then seek back with the debug panel. The panel moves the mix, but in physics the canvas and Tidy label update only from the stopped frame loop. In scrubbing the dots, ghosts and slider also stay stale because the local range input is the only paused seek path that calls draw. The paused stage should show the sought pose without advancing time.
- evidence: read
- severity: medium
- fix: site/src/live/guides/scrubbing.ts
- size: function
- cause: no draw subscription for external seeks while paused
- confidence: sure

## Resizing the paused physics demo stretches the boxes
- where: site/src/live/guides/physics.ts:114 (animation frame)
- scenario: Pause the physics stage, then narrow the window or rotate a tablet while the stage stays mounted. CSS changes the canvas display width immediately, but the backing buffer and world-to-canvas scale stay at the old width until Play. The browser stretches the last frame horizontally instead of showing square boxes with the narrower fit.
- evidence: read
- severity: low
- fix:
- size: function
- cause: canvas sizing only runs during playback
- confidence: sure

## Holding the scrubber thumb does not freeze the recorded window
- where: site/src/live/guides/scrubbing.ts:100 (scrubber pointerdown handler)
- scenario: Grab the thumb at the live edge and hold it motionless before dragging back. Grabbing the thumb at its current value does not fire input, so the mix continues syncing and the ten-second window slides forward until the first movement. Holding long enough can drop the hop visible when the thumb was grabbed. The guide says syncing stops while the thumb is held.
- evidence: read
- severity: low
- fix:
- size: line
- cause: pause waits for a value change instead of pointerdown
- confidence: sure

## Files read
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/scrubbing.ts

<!-- done: 7 findings, files read: 3 -->
