## Making room for one spot can cut off three fading spots
- where: site/src/live/examples/light-board-looks.ts:84 (room)
- scenario: Select Chase, then Warm, then Cool in successive frames within one fade, and select Cool again before the Chase fade finishes. There are six retained spots, so the new Cool needs one slot. The loop retires all three Chase spots immediately because it checks capacity only between looks. Two spots that still fit should finish their fades.
- evidence: read
- severity: medium
- size: line
- cause: capacity checked outside the spot loop
- confidence: sure

## The light board stops on blur without settling its lights
- where: site/src/live/examples/light-board.ts:268 (start)
- scenario: Switch windows while a look is lit. Passing `settle: false` makes the loop stop immediately with the stage still lit. CLAUDE.md requires demos on a transport to pass their mixes for the 400 ms fade unless the demo itself seeks back. The light board has no such seek in its playback.
- evidence: read
- severity: medium
- size: line
- cause: focus settling explicitly disabled
- confidence: sure

## The light board queues cues from its rendering loop
- where: site/src/live/examples/light-board.ts:259 (start frame callback)
- scenario: During the automatic show, a frame that finds fewer than two pending looks calls `looks.read()`, which cues the next look and writes to the history tape. This violates CLAUDE.md's sync, probe, and draw rule for frame loops. It also means cue creation depends on how often the host draws.
- evidence: read
- severity: medium
- fix: site/src/live/examples/light-board-looks.ts
- size: design
- cause: scheduling in the frame callback
- confidence: sure

## Light-board controls discard clicks while WebGPU initializes
- where: site/src/live/examples/light-board.ts:209 (start)
- scenario: On a cold WebGPU start, click Blackout while the adapter or device request is pending. The button is enabled and visible, but its handler is only installed after that promise resolves. The board starts its automatic show and never applies the requested blackout. The same gap affects Run the show and the play/pause control.
- evidence: read
- severity: medium
- size: function
- cause: controls rendered before handlers are installed
- confidence: sure

## Seeking across an order or mode change restores mixes the demo no longer draws
- where: site/src/live/examples/stack-order.ts:339 (rebuild)
- scenario: Let the discs turn, swap two neighbors, then seek with the debug panel to before the swap. Transport history rejoins the dropped pair and parks the replacement pair's cues. The demo still probes only the replacement pair and retains the replacement captions and grids. It draws bare ramps instead of the earlier discs. It has already closed the restored pair's GPU sides and removed those mixes from the panel.
- evidence: read
- severity: medium
- size: design
- cause: transport membership is rewound independently of rendering and control state
- confidence: sure

## The stack-order Pause button ignores clicks during device initialization
- where: site/src/live/examples/stack-order.ts:354 (start)
- scenario: Click the visible Pause button before the initial WebGPU device request resolves. The button already says Pause, but the play/pause handler is attached only in `start`. When the device arrives, the discs animate despite the click. Mode and order controls installed during setup do retain their early selections.
- evidence: read
- severity: low
- size: function
- cause: play handler installed after asynchronous setup
- confidence: sure

## The sequence keeps playing while the scrubber thumb is held
- where: site/src/live/examples/sequence.ts:89 (sequence input handlers)
- scenario: Grab the range thumb and hold it still before dragging. The browser emits no `input` event until the value changes, so the mix continues syncing and moves the bars and thumb while the pointer is holding it. The scrubbable sequence promises to hold the mix while the slider is held.
- evidence: read
- severity: medium
- size: function
- cause: scrub hold begins on value change instead of pointer engagement
- confidence: sure

## Cancelled future looks displace the spots that should crossfade
- where: site/src/live/examples/light-board-looks.ts:76 (leave)
- scenario: While Warm is live in the automatic show and Cool and Chase are queued, manually select Chase. The pending Cool and Chase spots are put into 900 ms fades instead of being retired, even though they have never contributed light. The room calculation counts those four spots along with the two live Warm spots, so it cuts off both Warm spots immediately to free capacity for the manual Chase. Cancelling the pending spots would let Warm fade normally.
- evidence: read
- severity: medium
- size: line
- cause: pending cues are faded instead of cancelled
- confidence: sure

## The sequence advances once when initialized on an already paused stage
- where: site/src/live/examples/sequence.ts:102 (sequence frame registration)
- scenario: Pause the demo, scroll it out of view so it is torn down, then scroll it into view still paused. The sequence syncs when it builds the new mix, then again in the initial held draw. The frame wrapper omits the mix timestamp, so the loop supplies the later animation-frame time and the scrubber advances despite the stage hold. The initial held draw should use the timestamp already recorded by the mix.
- evidence: read
- severity: low
- size: line
- cause: frame clock wrapper omits timestamp
- confidence: sure

## The live GPU demos keep drawing to a lost device
- where: site/src/live/examples/light-board.ts:216 (start)
- scenario: Lose the WebGPU device after setup, for example after a GPU reset. The GPU side stops supplying its output buffers, but the draw closure still submits through a grid bound to the lost device. The same device is captured by stack-order, including when a new mode rebuilds its grids. Neither demo resumes rendering through a fresh device or its CPU drawing path.
- evidence: read
- severity: low
- fix: site/src/live/examples/stack-order.ts, site/src/live/gpu-grid.ts
- size: design
- cause: active rendering stays bound to the initial device
- confidence: sure

## Files read

site/src/live/examples/inks.ts
site/src/live/examples/light-board-looks.ts
site/src/live/examples/light-board.ts
site/src/live/examples/sequence.ts
site/src/live/examples/stack-order.ts

<!-- done: 10 findings, files read: 5 -->
