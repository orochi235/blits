## The debugging readout undercounts hidden voices
- where: site/src/live/guides/debugging.ts:177 (paint)
- scenario: With two idle voices and four overlapping hops, the five rows hold the first three voices, an omission line, and the newest voice. Two voices are hidden, but the omission line says “and 1 more”.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the omission row is counted as a visible voice
- confidence: sure

## A rate change can put the capped bar permanently out of phase
- where: site/src/live/guides/frame-loop-grid.ts:111 (rate input handler)
- scenario: Drag the slider from 1× to 0.5× on a display frame between capped ticks. The raw clock records the change at its last frame, but the capped clock records it at its older last tick. Once both clocks have reached the same host timestamp, the capped bar has spent the intervening time at the new rate and the raw bar at the old rate. The difference remains at steady speed and can build up across repeated slider changes. The comparison should show the same sweep at different sampling rates.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: rate writes use different last-sync timestamps
- confidence: sure

## Branching from a completed fetch's past can leave its light busy indefinitely
- where: site/src/live/guides/status-lights.ts:91 (fetchIt)
- scenario: Let the initial fetches finish, seek back to 1 second so jobs shows pending and fetching, then click Fetch inbox to branch. Jobs' original completion and the recorded light and text updates are cut off. The restored jobs reply reaches its hit, but send returns immediately because the original request was already removed from pending. The real jobs query is idle and will issue no further event until explicitly fetched again, so the jobs row keeps pulsing and reporting a fetch that no longer exists.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: restored busy state is never reconciled with completed queries after branching
- confidence: sure

## Seeking the lamp demo after a resize mixes the old pointer with new lamp positions
- where: site/src/live/guides/patch-library.ts:124 (measure)
- scenario: Hover near an outer lamp at a wide viewport, then narrow the viewport enough to move the lamps inward and seek back to the hover. The mix restores the recorded host pointer, but the patch reads x and y from the same mutated bulb objects at their new offsets. The old frame can light a different lamp or change the brightness of the lamp that was under the pointer. The flicker step also reads the new x when it replays state.
- evidence: read
- severity: medium
- fix: site/src/snippets/guides/patch-library/glow.ts
- size: design
- cause: lamp geometry is mutable subject data outside recorded inputs
- confidence: sure

## Releasing Space can send a gust without a press on the canvas
- where: site/src/live/guides/physics.ts:132 (canvas keyup handler)
- scenario: With focus on the control before the canvas, hold Space, move focus to the canvas with Tab, and release Space. The canvas receives only keyup and sends a gust. Its Space activation should require a press that began on the canvas.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the keyup handler has no matching keydown check
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/frame-loop-grid.ts
site/src/live/guides/patch-library.ts
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/status-lights.ts

<!-- done: 5 findings, files read: 6 -->
