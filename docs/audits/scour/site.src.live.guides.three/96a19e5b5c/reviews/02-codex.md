## A panel edit starts the ticker during Pause or simulated Hide
- where: site/src/live/guides/frame-loop.ts:83 (run)
- scenario: Pause during a trip, then change its weight or rate in the debug panel after a sync. The mix wakes the ticker, which resumes syncing despite the page pause. The same wake bypasses the simulated hidden interval, which should produce no frames until it ends.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ticker wake and sync ignore the stage state
- confidence: sure

## Run again while paused loses the automatic trip
- where: site/src/live/guides/frame-loop.ts:194 (run)
- scenario: Pause, press Run again, then press Play. The replacement demo skips the initial cue because it starts held. Play only wakes the empty mix, which goes straight to asleep instead of playing the trip from the start as an unpaused restart does.
- evidence: read
- severity: low
- fix:
- size: function
- cause: initial cue is conditional on the initial hold state
- confidence: sure

## The scrubber cannot seek exactly to the latest displayed time
- where: site/src/live/guides/in-order.ts:94 (demo setup)
- scenario: With a fractional frame timestamp, the slider's default one-millisecond step is measured from its fractional minimum. When the latest time is off that grid, the browser rounds the value and the right endpoint seeks to an earlier time than the advertised maximum.
- evidence: read
- severity: low
- fix:
- size: line
- cause: implicit integer slider step
- confidence: sure

## Tracking cleanup leaves the last animated transform on a retained element
- where: site/src/live/guides/react-stage.tsx:83 (StageProvider.track)
- scenario: Detach the tracking ref from an element that remains mounted while it is lifted or raised. Cleanup drops its mix state and removes it from the draw set, but the last inline transform remains visible indefinitely. The guide and its listing explicitly clear that transform when tracking ends.
- evidence: read
- severity: low
- fix:
- size: line
- cause: tracking cleanup omits the DOM transform reset
- confidence: sure

## Playing forward across a recorded breathing toggle leaves the button out of sync
- where: site/src/live/guides/react-stage.tsx:204 (BreatheSwitch)
- scenario: Stop breathing, seek back to when the cards were breathing, then play forward across the stop. The seek sets the label to Stop breathing, but ordinary forward sync replays the fade without a seek notification. The cards stop breathing while the mounted component and its button still say Stop breathing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: switch state only observes explicit seeks
- confidence: sure

## A zero-width canvas installs a degenerate camera projection
- where: site/src/live/guides/three-fit.ts:19 (createFit)
- scenario: Collapse the stage to zero width during a layout change before its next frame. Fit sets the camera aspect to zero and the field of view to 180 degrees, then updates the projection. The resulting projection has a division by zero and can produce non-finite coordinates for drawing or picking. Fit should wait for a positive width.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fitting accepts a zero layout width
- confidence: sure

## Moving meshes can fork the recorded run immediately after a seek
- where: site/src/live/guides/three.ts:268 (draw frame)
- scenario: Hover the mesh row, then seek backward with the debug panel while the last canvas pointer position is still stored, such as when initiating the seek with the keyboard. If a different mesh occupies that position in the restored pose, the frame calls hover, which fades or cues a glow and records a new host call. That discards the tape ahead of the seek, so later seeks no longer restore the original hover sequence. The draw loop should respect playback without authoring new motion.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the frame loop records hover transitions against historical poses
- confidence: sure

## The first Three frame starts at an arbitrary point in the motion
- where: site/src/live/guides/three.ts:137 (demo setup)
- scenario: Open the guide several seconds into the document lifetime, or press Run again. Bob, spin, and wave are cued on an unsynced transport, so they start at time zero. The first frame advances to the document timestamp and skips the opening, including the staggered entries for any first frame later than their delays. A restart should start the loops and their delays from the new run.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cues precede the transport's initial sync
- confidence: sure

## Stopping one Three scene clears another scene's picking hooks
- where: site/src/live/guides/three.ts:229 (demo teardown)
- scenario: Mount two instances of the guide, then stop the first while the second is still live. The second instance replaced the first instance's page-global offer, but the first instance's cleanup unconditionally replaces it with an empty offer. The panel can no longer pick or outline the remaining scene.
- evidence: read
- severity: low
- fix: packages/panel/src/offer.ts
- size: design
- cause: global picking registration has no ownership-aware cleanup
- confidence: sure

## Files read
site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/three-fit.ts
site/src/live/guides/three.ts

<!-- done: 9 findings, files read: 6 -->
