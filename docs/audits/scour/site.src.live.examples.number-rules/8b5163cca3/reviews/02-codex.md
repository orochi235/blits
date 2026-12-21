## Repeated rule changes while paused retain every replaced preview
- where: site/src/live/examples/number-rules.ts:347 (choose)
- scenario: Pause the demo and repeatedly alternate two rule thumbnails. Each click allocates another large mix and cues its grid, but every displaced pick has the same end time as the current transport time. The preview helper only releases displaced picks strictly behind the history horizon or ahead of the current time on a discarded branch. Neither condition can become true while paused, even though a seek cannot select intermediate picks at that timestamp. Memory grows with the number of clicks.
- evidence: read
- severity: medium
- fix: site/src/live/examples/preview-picks.ts
- size: function
- cause: history retention for superseded same-time picks
- confidence: sure

## Full correction can tint the gray card under the full cast
- where: site/src/live/examples/white-balance.ts:184 (readouts)
- scenario: Leave Cast weight at 1 and set Correction weight to 1. Early in the warm-to-cool drift the card's blue component passes through 50.55 in byte units under the light. The code rounds it to 51 before dividing by the light, so the corrected blue rounds to 129 instead of the original 128. The CPU canvas repeats the readout's two conversions, and the WebGPU canvas also rounds the intermediate color in the stack helper. The card can therefore show a tint at the full cast and full correction where the page promises neutral gray.
- evidence: read
- severity: low
- fix: site/src/live/gpu-grid.ts
- size: function
- cause: intermediate sRGB byte quantization before division
- confidence: sure

## Files read

site/src/live/examples/crossfade.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/retheme.ts
site/src/live/examples/white-balance.ts

<!-- done: 2 findings, files read: 4 -->
