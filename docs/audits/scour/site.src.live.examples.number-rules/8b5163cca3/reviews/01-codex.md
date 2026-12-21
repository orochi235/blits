## Changing number rules while paused retains a mix for every click
- where: site/src/live/examples/number-rules.ts:337 (choose)
- scenario: Pause the sweep and click different thumbnails repeatedly → each click makes a new large mix and previewPicks retains every replaced mix, including its 16,128 subjects and GPU resources when enabled. All replacements get the same transport time, and eviction requires their end time to be strictly before the history horizon. While paused that horizon cannot move past the replacements, and a seek to their shared timestamp can only select one of them.
- evidence: read
- severity: medium
- fix: site/src/live/examples/preview-picks.ts
- size: function
- cause: history retention for superseded same-time selections
- confidence: sure

## Full white-balance correction can change the original scene colors
- where: site/src/live/examples/white-balance.ts:228 (draw)
- scenario: Leave Cast weight at 1 and set Correction weight to 1 at the warm end of the drift → the apple's green channel goes from 48 to 30 under the light and back to 47 after correction. The corrected view should recover 48 under the example's promise that division by the same light undoes the cast. The CPU canvas and readout use an intermediate toHex, and the GPU corrected view likewise rounds its input in layStack.
- evidence: read
- severity: low
- fix: site/src/live/gpu-grid.ts
- size: function
- cause: 8-bit rounding between multiplication and division
- confidence: sure

## Files read

site/src/live/examples/crossfade.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/retheme.ts
site/src/live/examples/white-balance.ts

<!-- done: 2 findings, files read: 4 -->
