## Repeated activation can move a hop button out of the demo
- where: site/src/live/guides/scrubbing.ts:73 (dot click handler)
- scenario: Focus a dot and press Enter several times quickly. Each click cues another 600 ms hop on the same subject, and the summed y channel adds all overlapping offsets. Four hops clustered around their peaks can lift the button and its projected ring far beyond the 9rem dot row and into the stage's clipped area. The focused control can disappear during ordinary keyboard use. Keep repeated activations within the demo's visible hop range.
- evidence: read
- severity: medium
- size: function
- cause: overlapping hop displacements sum without a bound
- confidence: sure

## Dragging the report slider under a panel hold queues every intermediate seek
- where: site/src/live/guides/in-order.ts:182 (demo setup)
- scenario: Pause the report in the debug panel, then drag the report slider back and forth several times before resuming in the panel. Every input calls timeline's seek, which the hold retains in its queue. Freeing the hold runs every queued seek synchronously, with seek notifications and redraws for intermediate positions that cannot be displayed before the final one. The queue can keep growing throughout the hold. Only the latest requested slider position is needed when the hold ends.
- evidence: read
- severity: low
- fix: site/src/live/play.ts
- size: function
- cause: the deferred slider input is queued without coalescing
- confidence: sure

## Files read

site/src/live/guides/in-order.ts
site/src/live/guides/scrubbing.ts

<!-- done: 2 findings, files read: 2 -->
