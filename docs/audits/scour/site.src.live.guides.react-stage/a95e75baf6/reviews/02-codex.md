## The lamp readout and pose stay stale when the paused demo is scrubbed
- where: site/src/live/guides/debugging.ts:146 (demo frame)
- scenario: Pause the live lamp demo, then seek in the debug panel between a resting frame and the middle of a hop. The mix seeks, but the lamp transform and voice readout still show the old frame until the live demo resumes. The same frame-only readout also fails to update the selected lamp label when a lamp is clicked while paused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rendering is tied exclusively to the playing loop
- confidence: sure

## A panel seek restarts the stopped frame-loop ticker
- where: site/src/live/guides/frame-loop.ts:83 (run)
- scenario: Press Hide during a trip, then seek in the debug panel before the timer expires. Seeking stirs the mix, and its unguarded ticker wake subscription schedules frames immediately. The sync adapter continues syncing during the simulated hide and the after callback can replace the hidden label with awake. The same wake path lets a seek restart ticking while the page's Pause control is on.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: ticker wake and sync bypass the demo's pause and hide gates
- confidence: sure

## The frame-loop demo ignores the reader's reduced-motion preference
- where: site/src/live/guides/frame-loop.ts:64 (run)
- scenario: Enable reduced motion in the browser or OS and run the demo. Its mix omits the documented media-query-backed reduce option, so the engine uses ordinary motion behavior, including the focus-loss fade, even though the guide says the animation loop honors reduced motion.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: live mix never receives the reduced-motion setting
- confidence: sure

## Leaving the window during a drag can leave the effects demo stuck scrubbing
- where: site/src/live/guides/in-order.ts:190 (scrub event handlers)
- scenario: Start moving the slider, switch windows while still dragging, and release the mouse in the other window. If the browser keeps the slider focused and does not deliver a change or pointercancel to it, none of the release handlers runs. On return the loop draws but never syncs, so the report stays frozen until another slider change or element blur.
- evidence: read
- severity: low
- fix:
- size: function
- cause: scrub release does not handle window blur
- confidence: likely

## Replaying a recorded breathing toggle leaves the React button out of step
- where: site/src/live/guides/react-stage.tsx:271 (BreatheSwitch)
- scenario: Stop breathing, seek to before the stop in the debug panel, and play through the recorded stop. The seek sets the React state to breathing, but normal playback replays the fade in sync without calling onSeek. The button keeps saying Stop breathing even after the voice is gone, and the next click merely corrects the label instead of restarting the motion.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: switch observes explicit seeks but misses tape calls replayed during sync
- confidence: sure

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts

<!-- done: 5 findings, files read: 6 -->
