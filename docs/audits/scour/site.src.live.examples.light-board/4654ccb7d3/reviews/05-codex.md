## The light board canvas does not redraw when the panel seeks a held demo
- where: site/src/live/examples/light-board.ts:265 (start)
- scenario: Hold the stage and use the debug panel to seek from Warm to Blackout → the transport goes to Blackout but the canvas and pressed buttons stay on Warm until the frame loop resumes. The frame callback is the only place that draws or updates the buttons, and holding the stage cancels that loop.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rendering only runs on animation frames
- confidence: sure

## The sequence resets its playback rate when it loops
- where: site/src/live/examples/sequence.ts:168 (sequence frame callback)
- scenario: Set the sequence mix to a different positive playback rate after the opening, then let it finish a lap → seeking to opening restores the original recorded rate, and the demo never reapplies the rate it was playing at. CLAUDE.md requires a rate write with a whole-score loop.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: lap seek omits the playback rate write
- confidence: sure

## Paused stack-order changes retain pairs after their history frames expire
- where: site/src/live/examples/stack-order.ts:387 (retire)
- scenario: Pause with the demo's Pause button and switch blend modes or swap discs repeatedly → every click retains two more mixes. The history frame buffer eventually sheds older paused frames by host time, but all these pairs have the same mix time and the retirement conditions only compare mix times to the horizon, so they accumulate for as long as playback stays paused.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: retirement ignores the expiry of held history frames
- confidence: sure

## Stack-order controls leave stale or cleared canvases while the stage is held
- where: site/src/live/examples/stack-order.ts:409 (rebuild)
- scenario: Use the example wrapper's pause control, then swap discs or choose another mode → the captions and pressed state update immediately, but CPU canvases and the pixel count keep the previous result, while the GPU canvases are unconfigured and recreated without drawing. The replacement pair should be drawn at the held time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rebuild updates the presentation without rendering
- confidence: sure

## Files read

site/src/live/examples/inks.ts
site/src/live/examples/light-board-looks.ts
site/src/live/examples/light-board.ts
site/src/live/examples/sequence.ts
site/src/live/examples/stack-order.ts

<!-- done: 4 findings, files read: 5 -->
