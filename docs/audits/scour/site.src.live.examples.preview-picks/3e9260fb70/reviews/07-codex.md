## The unmarked “no mode” preview reverses the visible color at the two crossings
- where: site/src/live/examples/blend-modes.ts:89 (ORDERED)
- scenario: Pick “no mode” and watch the blue disc overlap both orange bands. At fully covered cells the disc covers the lower band and the upper band covers the disc, so the crossings are blue and orange respectively. The caption omits the order marker that the page says distinguishes previews with different crossings.
- evidence: read
- severity: low
- fix: site/src/pages/examples/blend-modes.mdx
- size: line
- cause: normal compositing left out of the order-sensitive caption list
- confidence: sure

## Blend mode buttons silently discard clicks while WebGPU starts
- where: site/src/live/examples/blend-modes.ts:224 (gpuDemo setup)
- scenario: Click Multiply while the device request is pending. The visible button is enabled, but handlers are installed only in start, which selects Overlay unconditionally when the device arrives.
- evidence: read
- severity: low
- fix:
- size: function
- cause: enabled controls precede their handlers
- confidence: sure

## Hit flash presents usable-looking controls before they can accept input
- where: site/src/live/examples/hit-flash.ts:127 (gpuDemo setup)
- scenario: Click Auto while the device request is pending. The visible button accepts the click without a handler, then the demo starts with Auto on despite the attempted toggle. The mode and Double hit buttons also become enabled before their handlers exist.
- evidence: read
- severity: low
- fix:
- size: function
- cause: enabled controls precede their handlers
- confidence: sure

## Paused picks disappear from frame history while their frames are still seekable
- where: site/src/live/examples/preview-picks.ts:44 (keep)
- scenario: Pause Blend modes, select Multiply, let the transport record a frame at that paused time, then select Screen. Seek back with the same transport.seek({ frame }) call used by preview-picks.test.ts. The transport can restore Multiply's mix by frame number, but keep already removed the pick because both selections have the same mix time. Follow cannot restore the Multiply caption or grid and leaves Screen displayed.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: retirement uses mix time alone despite frame-addressable history
- confidence: sure

## Changing a choice behind the debugger's tape end forgets picks the tape still retains
- where: site/src/live/examples/preview-picks.ts:41 (keep)
- scenario: Play Threshold wipe, change the map twice at different times, then hold in the debug panel and rewind before the changes. Click another map while held and seek forward to the original changes. Held host calls behind the tape end do not cut the tape, but keep truncates all prior pick intervals and removes the future picks anyway. When their mixes return on replay, follow no longer has the map or mode metadata to show them.
- evidence: read
- severity: medium
- fix: site/src/live/examples/blend-modes.ts, site/src/live/examples/hit-flash.ts, site/src/live/examples/threshold-wipe.ts
- size: design
- cause: selection assumes a held host call replaced the recorded future
- confidence: sure

## Divide and Linear Burn show order-dependent edges without an order marker
- where: site/src/live/examples/blend-modes.ts:89 (ORDERED)
- scenario: In Divide or Linear Burn, inspect the partially covered edge of the blue disc where it crosses the fully covered orange bands. Each layer clamps its blend before interpolating by coverage. A partly covered blue layer applied before orange therefore clips different values than the same layer applied after orange, even at mirrored points over the same ramp color. Both captions omit the marker the page says identifies crossings that differ.
- evidence: read
- severity: low
- fix:
- size: line
- cause: order classification overlooks partial-coverage clipping
- confidence: likely

## Clicking the selected hit mode erases a hit already in progress
- where: site/src/live/examples/hit-flash.ts:181 (choose)
- scenario: Turn off Auto, click the middle creature, then click the already pressed Difference button before its flash ends. The button leaves the mode at Difference but replaces its mix, so the flash cuts to the base scene instead of completing its 380 ms pass. With Auto on, the same redundant click restarts the staggered cycle at the first creature.
- evidence: read
- severity: low
- fix:
- size: line
- cause: selecting the active mode unconditionally replaces the mix
- confidence: sure

## Files read

site/src/live/examples/blend-modes.ts
site/src/live/examples/hit-flash.ts
site/src/live/examples/preview-picks.ts
site/src/live/examples/threshold-wipe.ts

<!-- done: 7 findings, files read: 4 -->
