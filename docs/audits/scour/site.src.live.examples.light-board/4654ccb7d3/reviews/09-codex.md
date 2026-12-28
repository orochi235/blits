## Pressing Blackout again briefly relights the stage
- where: site/src/live/examples/light-board-looks.ts:114 (select)
- scenario: Click Blackout, let it take the stage fully to black, and click Blackout again. The board fades out the old master and fades in an identical new one. The master channel multiplies the two weighted filters, so halfway through the transition each transmits half the light and the stage shows at one-quarter strength. Selecting Blackout while already black should keep the stage black.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: re-cue of the selected blackout through multiplicative fades
- confidence: sure

## Look buttons accept changes that disappear on the next panel seek
- where: site/src/live/examples/light-board.ts:197 (choose)
- scenario: Select Warm, let the clock advance, select Cool, and use the panel to hold and rewind to Warm. Click Chase while the panel still holds the clock. The fades and cues change the current board while the held tape has Cool ahead, so those calls go unrecorded. A panel seek rebuilds the board without the accepted Chase selection. Disable look and run controls while their changes cannot be recorded, as the debugging guide does for its cue controls.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: look controls lack the held-tape guard
- confidence: sure

## Changing order or blend mode while rewound can discard a recorded comparison
- where: site/src/live/examples/stack-order.ts:379 (refresh)
- scenario: Choose multiply after seeing overlay, then hold the panel and seek back to overlay. Click a swap while still held. The tape has the multiply pick ahead, so the clock suppresses recording the change. The demo still calls previewPicks.keep, which shortens every saved pick to the current time and closes the now-future multiply mixes. Seeking forward should restore the recorded multiply comparison, but the demo has already discarded its pick.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: saved picks are pruned during an unrecorded control change
- confidence: sure

## A comparison change updates the display directly from its input handler
- where: site/src/live/examples/stack-order.ts:384 (refresh)
- scenario: Click a mode or swap button after initialization. The handler calls refresh, and picks.keep immediately invokes its display callback, which updates the caption, mode buttons, and order chips and rebuilds the render grids. CLAUDE.md requires the demo to draw from paint, which the loop calls after input. The early chip update through refresh before device initialization also bypasses paint.
- evidence: read
- severity: low
- fix: site/src/live/examples/preview-picks.ts
- size: function
- cause: keeping a pick also displays it synchronously
- confidence: sure

## The WebGPU difference percentage stays stale as a paused stage fades out
- where: site/src/live/examples/stack-order.ts:404 (due)
- scenario: Pause an overlay comparison with some differing pixels, then move focus to another window. The loop lowers both mixes' gains to zero over 400 ms. The GPU grids redraw and end with identical ramps, but the percentage keeps its pre-blur value because the pair and mix time stay the same. The readout should reach 0.0% with the canvases.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: difference cache omits gain
- confidence: sure

## Files read

site/src/live/examples/light-board-looks.ts
site/src/live/examples/light-board.ts
site/src/live/examples/sequence.ts
site/src/live/examples/stack-order.ts
<!-- done: 5 findings, files read: 4 -->
