## Changing mode or order makes earlier stack-order frames unreadable
- where: site/src/live/examples/stack-order.ts:335 (rebuild)
- scenario: Change Overlay to Multiply, then seek back to before the change in the panel → the transport restores the former members, while the canvases and readout still reference the replacement mixes and the controls still say Multiply. The historical frame should use the restored mixes and mode.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: renderer and control state follow the latest rebuild outside transport history
- confidence: sure

## Fast look changes cut more spots than needed
- where: site/src/live/examples/light-board-looks.ts:85 (room)
- scenario: Select Warm, let it fade in, select Chase, then switch back to Warm while the first Warm is still fading. Five spots are present and the incoming Warm needs two slots. The inner loop retires both spots of the oldest Warm even though freeing one slot is enough.
- evidence: read
- severity: low
- fix:
- size: line
- cause: capacity threshold is only checked between looks
- confidence: sure

## Taking manual control can cut live spots to make room for canceled future spots
- where: site/src/live/examples/light-board-looks.ts:81 (room)
- scenario: Start the automatic show from the unlit board and let Warm light up. While Cool and Chase are still pending, click Chase. The two live Warm spots and three incoming Chase spots fit in six layers, but leave starts fades on the four pending spots and room counts them toward capacity. It cuts the Warm spots immediately, losing their crossfade.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: canceled pending voices count as visible layers
- confidence: sure

## The light board skips the focus-loss fade
- where: site/src/live/examples/light-board.ts:268 (start)
- scenario: Switch tabs with a lit look or with the show running → the loop stops immediately and leaves the current image lit. CLAUDE.md calls for transport demos to pass their mixes to settle. This frame loop never seeks backward itself.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: settling disabled on a transport demo
- confidence: sure

## Paused mode and order changes accumulate whole pairs of mixes
- where: site/src/live/examples/stack-order.ts:335 (rebuild)
- scenario: Pause, then repeatedly swap discs or try blend modes → every click drops two mixes into history at the same mix time. The transport trims dropped mixes by mix time, so the retention window never advances while paused. The retired mixes and their per-cell state accumulate even though only the newest pair is rendered.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: whole-mix replacement stored in time-based history while time is stopped
- confidence: sure

## An active light board stays on the lost GPU after device loss
- where: site/src/live/examples/light-board.ts:214 (start)
- scenario: Open with WebGPU, then lose the device during a graphics reset → the light board continues submitting to the lost device as its clock and controls advance. The CPU path is selected only at startup. Stack Order has the same failure and continues updating its CPU-derived percentage while the canvases cannot refresh.
- evidence: read
- severity: medium
- fix: site/src/live/examples/stack-order.ts
- size: design
- cause: renderer backend is chosen once and never recovered
- confidence: sure

## Sequence advances once when it mounts already paused
- where: site/src/live/examples/sequence.ts:102 (demo frame setup)
- scenario: Pause the live example, scroll it out of view and back, or restart it while paused → the new mix is synced during setup, but the loop's wrapper exposes only rebase. The held loop cannot use the mix's timestamp for its one initial draw, so it syncs to the later animation-frame timestamp and advances the slider while paused.
- evidence: read
- severity: low
- fix:
- size: line
- cause: loop clock wrapper omits the current mix timestamp
- confidence: sure

## Files read
site/src/live/examples/inks.ts
site/src/live/examples/light-board-looks.ts
site/src/live/examples/light-board.ts
site/src/live/examples/sequence.ts
site/src/live/examples/stack-order.ts

<!-- done: 7 findings, files read: 5 -->
