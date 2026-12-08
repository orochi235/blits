## Light board stops on blur without settling its voices
- where: site/src/live/examples/light-board.ts:268 (start)
- scenario: Switch tabs while Chase is showing. The board freezes at its current brightness and resumes there. The repository requires transport demos to pass their mixes to the loop so the voices fade to rest and rise on focus.
- evidence: read
- severity: low
- fix:
- size: line
- cause: focus settling disabled
- confidence: sure

## Light-board look and playback controls ignore clicks during device initialization
- where: site/src/live/examples/light-board.ts:192 (demo setup)
- scenario: Click Warm or Run the show while the browser is still requesting a WebGPU device. The visible, enabled button has no handler yet, so the action disappears and the board starts with no selected look.
- evidence: read
- severity: low
- fix:
- size: function
- cause: handlers installed after asynchronous initialization
- confidence: sure

## Making room for one new spotlight cuts an entire outgoing group
- where: site/src/live/examples/light-board-looks.ts:85 (room)
- scenario: Click Chase, let its spots come up, click Chase again, then click Cool during that crossfade once the second Chase is visible. There are six Chase spots with fading or rising weight and Cool needs one slot. The inner loop cuts all three spots in the first Chase, abruptly removing two that could still have faded normally.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: capacity checked only between looks
- confidence: sure

## Stack-order history restores earlier mixes while the display keeps drawing the latest pair
- where: site/src/live/examples/stack-order.ts:337 (rebuild)
- scenario: Let Overlay run, switch to Multiply, then use the debug panel to seek to before the switch. Transport history rejoins the dropped Overlay mixes, but the demo has destroyed their grids, and its probes, grids, captions and controls still reference the Multiply build. The earlier order comparison cannot be restored on screen.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: active display state outside transport history
- confidence: sure

## Cancelled future looks take spotlight slots away from visible looks
- where: site/src/live/examples/light-board-looks.ts:76 (leave), site/src/live/examples/light-board-looks.ts:82 (room)
- scenario: Start the show and click Chase just after the Warm-to-Cool transition starts. The queued auto Chase still has three unstarted spots. The default fade changes those spots from pending to fading for 900 ms, so room counts them and cuts Warm and Cool spots that are already on screen. The two Warm spots, one Cool spot and three new Chase spots would have fit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending spots faded as visible spots
- confidence: sure

## A look with no fixtures can hang automatic playback
- where: site/src/live/examples/light-board-looks.ts:110 (read)
- scenario: Supply a valid Warm look followed by a plain unlit look with spots: [] and no gel or blackout. Run the show and read it. Each attempt to queue the unlit look creates zero voices, so current() keeps returning Warm as the last look and the while loop repeatedly queues the same empty look.
- evidence: read
- severity: low
- fix:
- size: function
- cause: queue progress depends on a look owning a voice
- confidence: sure

## Asynchronous canvas setup failures bypass the demo's cleanup
- where: site/src/live/examples/light-board.ts:192 (demo setup), site/src/live/examples/stack-order.ts:249 (demo setup)
- scenario: On a browser that supplies a GPU device but refuses a WebGPU canvas context, grid construction throws inside the device promise callback after setup has returned. The rejection is unhandled, the generic demo failure display never appears, and partial initialization survives. Stack-order also registers mix and grid cleanup only after its initial rebuild succeeds.
- evidence: read
- severity: medium
- fix: site/src/live/demo.ts
- size: design
- cause: asynchronous setup outside synchronous error handler
- confidence: sure

## GPU order comparison shows the percentage from an earlier frame
- where: site/src/live/examples/stack-order.ts:383 (start)
- scenario: Play Overlay with the two different orders on WebGPU. The pink difference mask updates every drawn frame as the discs move, but the text uses the last CPU probes and can be about 250 ms behind. The equivalent CPU path updates the mask and text from the same frame.
- evidence: read
- severity: low
- fix:
- size: function
- cause: difference mask and readout sampled at different rates
- confidence: sure

## Stack-order playback control ignores clicks during device initialization
- where: site/src/live/examples/stack-order.ts:249 (demo setup)
- scenario: Click the visible Pause button while a WebGPU device request is pending. Its handler is installed only in start(), so the discs begin spinning after the ignored click.
- evidence: read
- severity: low
- fix:
- size: function
- cause: playback handler installed after asynchronous initialization
- confidence: sure

## Sequence comment gives the wrong relationship between the last two bars
- where: site/src/live/examples/sequence.ts:48 (demo setup)
- scenario: Read the displayed example's comment and scrub to when the second bar first moves. The third bar is still at the start because its anchor uses by: 250. The comment says the third starts with the second.
- evidence: read
- severity: low
- fix:
- size: line
- cause: comment omits anchor offset
- confidence: sure

## Files read

site/src/live/examples/inks.ts
site/src/live/examples/light-board-looks.ts
site/src/live/examples/light-board.ts
site/src/live/examples/sequence.ts
site/src/live/examples/stack-order.ts

<!-- done: 10 findings, files read: 5 -->
