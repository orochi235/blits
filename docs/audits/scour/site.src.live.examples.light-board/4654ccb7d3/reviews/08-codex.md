## Light board accumulates every click while WebGPU initializes
- where: site/src/live/examples/light-board.ts:197 (choose)
- scenario: While the browser is still answering the WebGPU device request, repeatedly click the look or Run the show buttons. Each click adds a closure to an unbounded queue. If the request remains pending, the queue keeps growing and the stage never responds. If the request eventually resolves, startup executes the whole backlog at one mix time, although only the resulting selection and run state can be displayed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unbounded pre-start command queue
- confidence: sure

## Stack Order's percentage can stay nonzero after the two views settle to the same image
- where: site/src/live/examples/stack-order.ts:404 (due)
- scenario: With WebGPU enabled, pause Overlay at a frame where the readout reports differing pixels, then move focus to another window. The loop fades both mixes' gain to zero while the transport stays at the paused time. The canvases redraw and end up showing the same ramp, but the count remains cached against the unchanged pair and time. A panel seek within the same 250 ms bucket can also redraw the comparison without updating its percentage.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: comparison cache ignores gain changes and seeks within a bucket
- confidence: sure

## Taking over the automatic show stops sweeping spots before they finish fading
- where: site/src/live/examples/light-board-looks.ts:94 (leave)
- scenario: While the automatic Cool look is visibly sweeping across the stage, click Blackout. The outgoing spot stays fixed at its current position for the entire fade because its handle rate is set to zero to hold the envelope. The same Cool-to-Blackout transition in manual mode keeps the spot sweeping through the fade. Holding the outgoing intensity should preserve the sweep's playback.
- evidence: read
- severity: low
- fix:
- size: design
- cause: automatic envelope and sweep share one voice clock
- confidence: sure

## Files read

site/src/live/examples/light-board-looks.ts
site/src/live/examples/light-board.ts
site/src/live/examples/sequence.ts
site/src/live/examples/stack-order.ts

<!-- done: 3 findings, files read: 4 -->
