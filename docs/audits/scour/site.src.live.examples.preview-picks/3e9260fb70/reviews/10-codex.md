## Replacing a pick at a paused time erases it from earlier frames
- where: site/src/live/examples/preview-picks.ts:44 (previewPicks.keep)
- scenario: Pause Blend Modes, select a mode, let a new frame render, then select another mode at the same mix time. Seek to the intervening frame by frame number. The first selection has been removed from the list that follow searches, even though frame seeks distinguish the two selections and can restore its mix.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: retention uses mix time alone
- confidence: sure

## A new selection under a debugger hold discards picks still on the tape
- where: site/src/live/examples/preview-picks.ts:41 (previewPicks.keep)
- scenario: In Threshold Wipe, change from Iris to Clouds, hold the transport in the debugger and seek to an earlier Iris frame, then click Diagonal. The hold leaves the Clouds calls on the tape because they are ahead of the cursor. The helper nevertheless removes and closes the Clouds pick. Seeking forward can restore its mix, but the helper can no longer restore the matching map and controls.
- evidence: read
- severity: medium
- fix: site/src/live/examples/threshold-wipe.ts, site/src/live/examples/hit-flash.ts, site/src/live/examples/blend-modes.ts, site/src/live/examples/stack-order.ts, site/src/live/examples/number-rules.ts
- size: design
- cause: every keep is treated as a recorded branch replacement
- confidence: sure

## The caption omits modes whose two crossings differ
- where: site/src/live/examples/blend-modes.ts:89 (ORDERED)
- scenario: Select “no mode” and watch the blue disc cross both orange bands. At full coverage the blue disc wins at the lower band and the orange band wins at the upper band. Divide and Linear Burn also differ around partially covered pixels where clipping occurs before opacity interpolation. The captions omit “ordered” even though the example describes unmarked crossings as looking alike.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: incomplete ordered-mode list
- confidence: sure

## Blend mode buttons accept clicks before their handlers exist
- where: site/src/live/examples/blend-modes.ts:224 (Blend Modes setup)
- scenario: On a browser with slow WebGPU initialization, click Multiply while the thumbnail buttons are visible. The handler is installed only after the device resolves, and setup selects Overlay regardless of the click. The control should either retain the selection or stay disabled until it can act.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: controls enabled before device readiness
- confidence: sure

## Hit Flash drops input while the GPU device loads
- where: site/src/live/examples/hit-flash.ts:127 (Hit Flash setup)
- scenario: Click Auto or select Color Dodge during a slow device request. Both buttons are enabled, but setup waits for the device before wiring input and always starts with Difference and Auto enabled. The controls should either honor the input or remain disabled until they can act.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: controls enabled before device readiness
- confidence: sure

## Files read
site/src/live/examples/blend-modes.ts
site/src/live/examples/hit-flash.ts
site/src/live/examples/preview-picks.ts
site/src/live/examples/threshold-wipe.ts
<!-- done: 5 findings, files read: 4 -->
