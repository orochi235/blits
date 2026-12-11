## Returning to the frame-loop demo before its first settling frame can finish the trip offscreen
- where: site/src/live/guides/frame-loop.ts:202 (focus)
- scenario: Cue a trip, switch tabs partway through it, and return after several seconds in a browser that suspends animation frames in the background. If no settling frame ran, focus sees resting still true, clears it, and rises the trip without rebasing. The first visible frame then syncs across the whole background gap and can finish the trip immediately. The demo should resume at the position it reached before frames stopped.
- evidence: read
- severity: medium
- size: line
- cause: focus assumes a pending settle kept receiving frames
- confidence: sure

## Releases of pointer capture can leave the in-order scrubber holding playback
- where: site/src/live/guides/in-order.ts:217 (end)
- scenario: Drag the range on a touch browser that uses implicit pointer capture and loses that capture during the gesture. A lostpointercapture event on the slider leaves pointer and held set because only window pointerup and pointercancel and blur are registered. If the pointer finishes outside the browsing context, playback keeps skipping sync until another release or blur reaches the demo. Capture loss on the active slider pointer should release the scrub, as the scrubbing guide does.
- evidence: read
- severity: low
- size: line
- cause: missing lostpointercapture handler
- confidence: likely

## Files read

site/src/live/guides/frame-loop.ts
site/src/live/guides/in-order.ts
site/src/live/guides/react-stage.tsx
site/src/live/guides/react.ts
site/src/live/guides/redraw.ts

<!-- done: 2 findings, files read: 5 -->
