## The hidden-tab demo advances a separate clock for Catch up
- where: site/src/live/guides/frame-loop.ts:140 (endHiddenPlay)
- scenario: Cue a trip and click Hide with Catch up selected. The demo measures time in hiddenSince and hiddenPlayed and feeds a synthetic timestamp to sync. For the uninterrupted case shown in the guide, skipping frames and syncing the actual return timestamp should let the mix clock account for the gap itself, as CLAUDE.md requires.
- evidence: read
- severity: medium
- size: design
- cause: hidden playback timed outside the mix
- confidence: sure

## Switching to Catch up after returning can jump a trip forward
- where: site/src/live/guides/frame-loop.ts:170 (Catch up click handler)
- scenario: Cue a trip, hide with Pick up selected, and let it return. Click Catch up while the resumed trip is still moving. Pick up leaves the old hidden interval in hiddenPlayed, and the click immediately advances the current trip by that interval. The newly selected return mode should apply to the next hide without changing the trip that already resumed.
- evidence: read
- severity: medium
- size: function
- cause: retained elapsed time from a completed hide
- confidence: sure

## Pick up can retain catch-up time committed during the same hide
- where: site/src/live/guides/frame-loop.ts:184 (stopped)
- scenario: Select Catch up, click Hide during a trip, press the page's Pause button partway through the hide, and select Pick up before the hide ends. Pausing has already synced the hidden play time into the mix. On return and resume, the bar picks up from the advanced pose even though Pick up was selected before return.
- evidence: read
- severity: low
- size: function
- cause: applying the return mode before the hidden interval ends
- confidence: sure

## The report scrubber snaps back while the debug panel holds its mix
- where: site/src/live/guides/in-order.ts:185 (onInput)
- scenario: Pause the report's mix in the debug panel, then drag the report's Time slider earlier. The panel's hold defers the host seek, so refresh immediately writes the old playhead back into the thumb. Releasing the panel hold then applies the queued seek. The slider should seek immediately when available or reflect that seeking is unavailable while the panel controls the mix.
- evidence: read
- severity: low
- size: design
- cause: assuming a seek runs synchronously under a debugger hold
- confidence: sure

## Rewinding a paused mix keeps the guide drawing indefinitely
- where: site/src/live/guides/frame-loop.ts:89 (idle)
- scenario: Leave the guide itself playing, pause its mix in the debug panel, and rewind before a recorded trip cue. The hold has rate zero, but the cue still counts as future work, so the ticker keeps syncing and the frame counter keeps climbing while the pose is fixed. The React guide also disables sleep for any recorded future, so its draw counter climbs under the same panel pause. Both should idle until the panel advances or resumes the mix.
- evidence: read
- severity: medium
- fix: site/src/live/guides/react-stage.tsx, site/src/live/loop.ts
- size: design
- cause: testing for recorded calls without checking whether the clock can reach them
- confidence: sure


## Files read
site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts

<!-- done: 5 findings, files read: 5 -->
