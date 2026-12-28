## Catch-up trace draws B advancing before its first probe back
- where: site/src/explainers/Time.tsx:212 (CatchUp)
- scenario: Play the default run past 3.7 s. The last sample in the shaded window holds B's old count and the first sample after it has the caught-up count. Passing both directly to trace draws a rising segment from inside the unread window. The count should stay flat through the gap and jump at the returning probe, as the dial does.
- evidence: read
- severity: low
- fix:
- size: function
- cause: interpolation across a discrete catch-up step
- confidence: sure

## Catch-up caption understates the step handed to B on a grid
- where: site/src/explainers/Time.tsx:165 (CatchUp)
- scenario: Set the grid to 1000 ms and leave the default 2200 ms away interval. B last samples the 1000 ms cell before going unprobed and samples the 3000 ms cell when it returns at 3700 ms, so that step receives 2000 ms. The caption says each step gets one whole cell or nothing. It should describe the difference between sampled cell times, including multiple cells when probes are skipped.
- evidence: read
- severity: low
- fix:
- size: line
- cause: caption assumes no grid cells are skipped
- confidence: sure

## Hide-tab trace shows the unrebased run moving while frames are withheld
- where: site/src/explainers/Time.tsx:340 (run)
- scenario: Set “Hide the tab at” to 500 ms and “Hidden for” to 100 ms, then step through the first frame back. The unrebased sweep and fade change on that frame, but the trace joins their held samples directly to the new samples. Its final dotted segment rises inside the shaded window even though the lamp was frozen there. Both traces should stay flat up to the return sample and show the change at that sample.
- evidence: read
- severity: low
- fix:
- size: function
- cause: interpolation across the hidden-to-visible jump
- confidence: sure

## Spring target trace draws intermediate targets the patch never uses
- where: site/src/explainers/State.tsx:242 (State)
- scenario: Play through a target flip near 1.5 s. The goal samples change from 1 to 0 between probes and the dashed trace connects them diagonally, depicting intermediate targets ahead of the flip. The spring and the post use only 1 or 0, so the graph should hold the old goal and show a step at the change.
- evidence: read
- severity: low
- fix:
- size: function
- cause: linear interpolation of a switching target
- confidence: sure

## Mixer caption says Ripple leaves with voices still playing at mute time
- where: site/src/explainers/Mix.tsx:199 (Mix)
- scenario: Run with the default 5 s mute setting. Ripple's last subject finishes around 4.22 s, before the mute starts, so Ripple cannot leave with the four looping voices at the end of the 1.5 s fade. The caption should qualify the simultaneous fade as applying to voices that remain.
- evidence: read
- severity: low
- fix: site/src/pages/mix.mdx
- size: line
- cause: caption counts a completed voice in the mute
- confidence: sure

## Files read

site/src/explainers/Mix.tsx
site/src/explainers/State.tsx
site/src/explainers/Time.tsx

<!-- done: 5 findings, files read: 3 -->
