## Switching blend modes leaves every previous large mix running
- where: site/src/live/examples/blend-modes.ts:330 (choose)
- scenario: Click thumbnails repeatedly → each old large mix disappears from the debug panel, but the shared transport still retains and advances its three voices over the large grid, alongside every subsequent selection. Destroying the old grid only frees its display buffers. Only the current large mix should remain active.
- evidence: read
- severity: high
- fix:
- size: function
- cause: mix close only unregisters the debug entry
- confidence: sure

## The blend-mode scrubber wraps its maximum back to the minimum
- where: site/src/live/examples/blend-modes.ts:352 (start)
- scenario: Focus the sweep slider and press End, or drag it fully right → the voices seek to 5000 ms, then the next frame writes 0 back to the slider because the phase is reduced modulo 5000. The thumb should stay at the chosen endpoint so the user can step left from it.
- evidence: read
- severity: low
- fix: site/src/live/play.ts
- size: function
- cause: inclusive slider bound paired with a modulo position
- confidence: sure

## Subtract is presented as having identical crossings even where layer order changes its output
- where: site/src/live/examples/blend-modes.ts:86 (ORDERED)
- scenario: Select subtract and scrub until the disc center is around x = 0.65. At the mirrored band edges around y = 0.35 and 0.65, blue subtracts at full coverage and orange subtracts at partial coverage. Orange clamps the red axis to zero before coverage is applied, so applying blue after orange removes more red than applying it before orange. The caption omits the order dependence and the example's explanation says those crossings look alike.
- evidence: read
- severity: low
- fix:
- size: function
- cause: ordered labels omit partial-coverage clamping
- confidence: sure

## Switching number rules leaves every previous large mix running
- where: site/src/live/examples/number-rules.ts:327 (choose)
- scenario: Click thumbnails repeatedly, especially last on a CPU browser → each old large mix disappears from the debug panel but stays on the shared transport, which still advances its looping disc and retains its voices and grid subjects. Only the currently selected rule's large mix should remain active.
- evidence: read
- severity: high
- fix:
- size: function
- cause: mix close only unregisters the debug entry
- confidence: sure

## The number-rule scrubber wraps its maximum back to the minimum
- where: site/src/live/examples/number-rules.ts:349 (start)
- scenario: Press End on the sweep slider or drag to its far right → it seeks to 5000 ms and the next frame snaps the thumb to 0. The slider should keep the chosen endpoint so the user can step backward from it.
- evidence: read
- severity: low
- fix: site/src/live/play.ts
- size: function
- cause: inclusive slider bound paired with a modulo position
- confidence: sure

## Seeking before a blend-mode selection clears the large preview for that mode
- where: site/src/live/examples/blend-modes.ts:331 (choose)
- scenario: Let the demo run, select multiply, then use the debug panel to seek to before that click → the transport parks the newly cued large mix's voices. The large view still reads that mix and says multiply, so it shows the bare ramp while the multiply thumbnail continues showing the historical layers.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the selected view is outside history but its voices are created and rewound on the tape
- confidence: sure

## Seeking before a number-rule selection clears the large preview for that rule
- where: site/src/live/examples/number-rules.ts:328 (choose)
- scenario: Let the demo run, select sum, then use the debug panel to seek to before that click → the large sum preview drops to the rule's rest because its voices are parked, while the sum thumbnail still shows the historical bands and disc.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the selected view is outside history but its voices are created and rewound on the tape
- confidence: sure

## Seeking back leaves stale white-balance weights in the sliders
- where: site/src/live/examples/white-balance.ts:167 (weigh)
- scenario: Change Correction weight from 0.5 to 1, then seek in the debug panel to before that change → the correction returns to weight 0.5 but the slider stays at 1. Adjusting Cast weight then silently sets Correction back to 1 because the shared handler writes both DOM values.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: weight controls only write to the voices and never reflect restored weights
- confidence: sure

## The corrected gray-card readout can disagree with the WebGPU canvas
- where: site/src/live/examples/white-balance.ts:187 (readouts)
- scenario: At the cool keyframe, leave Cast weight at 1 and Correction weight at 0.5 → the readout's green byte for the gray card is 112, while the WebGPU canvas computes 113. The CPU round-trip encodes the cast green as byte 94 before dividing, while the shader carries the original linear product into the divide.
- evidence: read
- severity: low
- fix:
- size: function
- cause: intermediate sRGB byte quantization only on the CPU
- confidence: sure

## Files read

site/src/live/examples/blend-modes.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/white-balance.ts

<!-- done: 9 findings, files read: 3 -->
