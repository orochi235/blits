## The Effects in order slider queues seeks that override the panel's inspection position
- where: site/src/live/guides/in-order.ts:182 (demo)
- scenario: With the debug panel holding the mix, drag the guide's Time slider and then seek to a different moment from the panel. The guide slider submits a deferred host seek. When the panel releases the mix, that older slider seek takes effect and playback resumes from it, overriding the later position chosen in the panel. Disable the guide slider while the panel holds the mix, as the scrubbing guide does.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: Slider ignores the timeline's debugger lock.
- confidence: sure

## A committed range adjustment can leave either guide paused indefinitely
- where: site/src/live/guides/scrubbing.ts:78 (demo)
- scenario: Adjust the scrubber using an assistive technology's native range increment action without moving DOM focus onto the range. The browser can commit the new value through input and change events without a pointer gesture or a later blur. The input handler sets slider.held, the default timeline ignores change, and the frame callback keeps skipping mix.sync after the adjustment. The Effects in order guide uses the same setup.
- evidence: read
- severity: low
- fix: site/src/live/play.ts, site/src/live/guides/in-order.ts
- size: function
- cause: The scrubbers have no release path for a committed adjustment outside a tracked gesture.
- confidence: likely

## Files read
site/src/live/guides/in-order.ts
site/src/live/guides/scrubbing.ts

<!-- done: 2 findings, files read: 2 -->
