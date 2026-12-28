## A drag that returns to its starting point pauses the demo
- where: site/src/explainers/kit/click.ts:30 (toggleOnClick)
- scenario: Press on the Voice explainer's canvas, drag across it, return within five pixels of the press, and release. The browser can deliver a click on the same canvas. The demo toggles playback even though the gesture was a drag.
- evidence: read
- severity: low
- fix:
- size: function
- cause: slop is checked only at the click endpoint
- confidence: sure

## Space can toggle a scrolled-out stage or swallow the page-scroll key
- where: site/src/explainers/kit/Explainer.tsx:316 (ExplainerBody)
- scenario: On the time page, scroll until the Catch-up canvas is above the viewport but its tracks and controls are still visible, with no other demo on screen. Press Space on the page. The shortcut counts the figure's remaining area, pauses or arms its offscreen canvas, and prevents the normal page scroll. Once the playback stage has left the viewport, its tracks and controls should not claim the page shortcut.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/space.ts
- size: function
- cause: shortcut visibility uses the entire figure while playback visibility uses the canvas
- confidence: sure

## A paused explainer skips the blur settle
- where: site/src/explainers/kit/Explainer.tsx:185 (ExplainerBody)
- scenario: Pause the Home explainer midway and switch to another app while the canvas is in view. Its swatches stay lifted and tinted on the held frame throughout the blur. The site decision in docs/decisions.md requires an explainer to settle the held poses to rest on blur while its playhead stays put.
- evidence: read
- severity: low
- fix:
- size: line
- cause: settling depends on the playback flag as well as blur
- confidence: sure

## Dragging on the Mix canvas changes the ledger selection
- where: site/src/explainers/kit/Explainer.tsx:339 (ExplainerBody)
- scenario: Press on one Mix column and drag horizontally to release over a different column on the same canvas. The browser can deliver a click to that canvas, and the explainer selects the release column and rebuilds the scene. The caption calls for a click to select a column, so a drag should leave the selection alone.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/click.ts
- size: function
- cause: the canvas pick handler bypasses the stage's gesture checks
- confidence: sure

## Scrubbing during the return leg of a boomerang can jump to zero on resume
- where: site/src/explainers/kit/Explainer.tsx:356 (ExplainerBody)
- scenario: Let Voice turn at the end under the default Boomerang mode. While it is coming back, scrub to an earlier interior point from the outward leg and press Play. The timeline first shows the selected point. On resume, the retained reverse-leg flag sends the playhead through the reverse path even though the seek restored a positive tape rate. That path jumps to zero instead of continuing from the selected point.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.ts
- size: function
- cause: the scrub restores the tape rate without reconciling the repeat direction
- confidence: likely

## Clicking the already selected Mix column discards the live mix and its history
- where: site/src/explainers/kit/Explainer.tsx:344 (ExplainerBody)
- scenario: In the Mix explainer, select a column, let the demo play and build history, and click the same column again. The picker returns the same focus value, but the unconditional config spread rebuilds the scene, closes the old player and replaces its mix and tape. With the debug panel open, even a held or rate-adjusted mix is replaced by a fresh one. Selecting the current ledger column should preserve the current run.
- evidence: read
- severity: low
- fix:
- size: function
- cause: a value-identical pick still replaces the config object
- confidence: sure

## Files read

site/src/explainers/kit/Explainer.tsx
site/src/explainers/kit/click.ts
site/src/explainers/kit/frameStore.ts
site/src/explainers/kit/hooks.ts
site/src/explainers/kit/prefs.ts
site/src/explainers/kit/space.ts

<!-- done: 6 findings, files read: 6 -->
