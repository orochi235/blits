## The speed slider cannot display rates set outside its range or between its steps
- where: apps/fireworks/src/main.ts:59 (showRate)
- scenario: Set the mix rate to 3× in a debugger or restore that rate from history. The readout reports 3× but the range input clamps its thumb to 2×. A debugger rate of 1.12× similarly rounds the thumb to 1.10×. Both controls are documented to follow the mix.
- evidence: read
- severity: medium
- fix: apps/fireworks/index.html
- size: function
- cause: live rate projected into a clamped and quantized input
- confidence: sure

## Short viewports can clip the controls and collapse the sky
- where: apps/fireworks/src/app.css:1 (#root layout)
- scenario: Open the show in a short split-screen window, especially with enlarged text. The controls wrap and the caption occupies more lines. The sky can shrink to zero, taking the start button with it, and the root clips content once the remaining children exceed its height. The app needs reachable controls and a usable sky at those sizes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed-height non-scrollable root with a collapsible canvas region
- confidence: sure

## A frame crossing multiple pacer passes skips launches
- where: apps/fireworks/src/show.ts:103 (pace step)
- scenario: At the supported 2× speed a foreground stall of roughly one second can move the mix over two pacer boundaries in one sample. With no fixed patch step, the callback jumps from pass n to n+2 or later. The previous-pass branch only handles n+1, and the current-pass branch never sends the beat of the fully skipped pass. Auto is documented to launch once per pass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: catch-up handles only adjacent pass numbers
- confidence: sure

## Launching on the frame a rise ends can waste an available whistle
- where: apps/fireworks/src/launch.ts:115 (tend)
- scenario: Make a volley that uses all six whistles with auto enabled. If a pacer beat lands on the same rendered frame that one rise ends, pace launches before tend returns the finished rise's whistle. The new shell sees an empty pool, records whistled as false, and remains silent for its entire rise even though the whistle was free at that mix time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pool checkout precedes reconciliation of ended rises
- confidence: sure

## A completed volley retains excess burst instruments indefinitely while idle
- where: apps/fireworks/src/sound.ts:126 (burstFor)
- scenario: With auto off, click Launch seven or more times close together, then leave the show running. Overlapping bangs allocate more than six burst graphs. The only trim runs during a later allocation or reassignment, so after the volley rings out every excess synth, filter and panner remains connected while the show idles, contrary to the stated pool bound once a volley ends.
- evidence: read
- severity: low
- fix: apps/fireworks/src/main.ts
- size: function
- cause: pool trim coupled to later hit booking
- confidence: sure

## Files read

apps/fireworks/src/app.css
apps/fireworks/src/frame.ts
apps/fireworks/src/launch.ts
apps/fireworks/src/main.ts
apps/fireworks/src/show.ts
apps/fireworks/src/sky.ts
apps/fireworks/src/sound.ts
<!-- done: 5 findings, files read: 7 -->
