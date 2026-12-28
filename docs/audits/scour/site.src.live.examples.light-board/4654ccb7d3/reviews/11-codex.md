## Light-board controls make changes that disappear when the debugger seeks
- where: site/src/live/examples/light-board.ts:197 (choose)
- scenario: Hold the light board in the debug panel and seek behind a recorded look change. Click Chase and then seek away and back. The control changes the live voices, but the held transport suppresses recording behind its tape end, so the Chase selection disappears. The look controls should refuse edits where the transport cannot record them.
- evidence: read
- severity: medium
- fix: site/src/live/play.ts
- size: function
- cause: missing debugger edit lock
- confidence: sure

## Stack-order rebuilds its mixes while debugger history cannot record the replacement
- where: site/src/live/examples/stack-order.ts:379 (refresh)
- scenario: Make a mode change, then hold the transport in the panel and seek back before that change. Click a blend mode or swap button. The callback joins two new mixes, drops the displayed pair and changes the saved picks while the debugger suppresses tape writes. The new pair cannot be restored by seeking, and the pick bookkeeping still treats the click as a recorded replacement. The controls should refuse the change at that tape position.
- evidence: read
- severity: medium
- fix: site/src/live/play.ts
- size: function
- cause: untaped mix replacement
- confidence: sure

## The GPU stack-order readout can describe a different frame than the three canvases
- where: site/src/live/examples/stack-order.ts:404 (due)
- scenario: Seek in the debug panel to another time inside the same 250 ms interval as the last count, with the same pair selected. The seek repaints immediately and all three grids redraw at the new pose. The readout skips recounting because the bucket is unchanged and the seek time differs from drawnAt. It should describe the newly displayed comparison, including when stepping repeatedly within one interval.
- evidence: read
- severity: low
- fix:
- size: function
- cause: time-bucket cache also applied to debugger seeks
- confidence: sure

## Rapid light-board changes cut visible spots before their fade finishes
- where: site/src/live/examples/light-board-looks.ts:98 (room)
- scenario: Let Chase reach full brightness, click Warm, then click Chase again within a few frames. The three first Chase spots and two Warm spots are still fading when the three new Chase spots are cued. The capacity check immediately removes two of the first Chase spots, even though the new spots begin at zero weight and the removed ones still carry most of the visible light. The outgoing spots should fade through the transition.
- evidence: read
- severity: medium
- fix: site/src/live/examples/light-board.ts
- size: design
- cause: spot budget reclaimed by cutting oldest live fade tails
- confidence: sure

## Stack-order leaves the old difference percentage on screen while a paused demo settles
- where: site/src/live/examples/stack-order.ts:404 (due)
- scenario: Pause on an overlay frame with a nonzero difference, then switch to another window. The mix gains settle to zero while transport time stays fixed, and the canvases show identical ramps. After the frame at that time has been counted once, due skips subsequent counts at the same time and for the same pair, so the readout can still claim that pixels differ.
- evidence: read
- severity: low
- fix:
- size: function
- cause: comparison cache ignores gain changes
- confidence: sure

## The light-board and stack-order play buttons can disagree with playback under the debugger
- where: site/src/live/examples/light-board.ts:193 (playPause setup)
- scenario: Hold either demo in the debug panel while its own transport rate is still 1. Its button continues to say Pause even though the panel has stopped playback. Clicking queues a rate change that has no visible effect during the hold and pauses the demo when the panel releases it. The control should reflect the effective playback state or be disabled while the panel owns playback.
- evidence: read
- severity: low
- fix: site/src/live/examples/stack-order.ts, site/src/live/play.ts
- size: function
- cause: playback toggle ignores the debugger's clock override
- confidence: sure

## Files read

site/src/live/examples/light-board-looks.ts
site/src/live/examples/light-board.ts
site/src/live/examples/sequence.ts
site/src/live/examples/stack-order.ts

<!-- done: 6 findings, files read: 4 -->
