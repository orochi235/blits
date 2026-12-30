## The rate slider applies one change at two different clock times
- where: site/src/live/guides/frame-loop-grid.ts:111 (rate input handler)
- scenario: While all lanes are playing at rate 1, move the slider to 0.5 between capped ticks. The raw transport last synced on the preceding animation frame, while the capped mix may still be several frames behind. Each clock applies the change at its own last sync, so the capped lane integrates part of the preceding interval at 0.5 while the raw lane integrates it at 1. The resulting phase offset persists when the lanes next sync to the same timestamp and can accumulate across slider inputs. The three lanes should share one rate history, with the cap affecting when a pose is shown.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: separate transports for clock advancement and capped rendering
- confidence: sure

## Focus settling bypasses the capped lane's frame cap
- where: site/src/live/guides/frame-loop-grid.ts:153 (demo frame setup)
- scenario: Return focus to the page while the capped bar is away from the start. The common loop raises the capped mix's gain before each display frame. Gain affects the next probe immediately, so the capped bar draws new positions on frames its 12 Hz ticker skipped. The readout correctly counts those positions and can show the capped lane running at the display refresh rate during the gain ramp.
- evidence: read
- severity: low
- fix:
- size: function
- cause: capped rendering probes gain changes on every display frame
- confidence: sure

## Seeking after a resize combines old pointer input with new lamp positions
- where: site/src/live/guides/patch-library.ts:123 (measure)
- scenario: Hover over a lamp at a wide viewport, resize the page so the lamps move closer together, then scrub to before the resize. The mix has recorded the old host pointer, but the same bulb objects still hold their new x and y. The near patch therefore computes a different distance and glow for the earlier frame. The flicker step also uses the live x when it needs to replay steps from a saved state. The recorded geometry and pointer should come from the same frame.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/patch-library/glow.ts
- size: design
- cause: mutable subject geometry is outside recorded host inputs
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/frame-loop-grid.ts
site/src/live/guides/patch-library.ts
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/status-lights.ts

<!-- done: 3 findings, files read: 6 -->
