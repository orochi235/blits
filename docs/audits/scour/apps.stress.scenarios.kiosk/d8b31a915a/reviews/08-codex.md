## Pausing across a wall swap separates the outgoing fade from the incoming start
- where: apps/stress/src/scenarios/kiosk/scenario.ts:53 (show)
- scenario: In the browser, pause the kiosk mix with the panel shortly before frame 18,000 and leave it paused across that frame. The browser keeps calling step, so show fades the old voice at the held mix time and pins the replacement to the advancing synthetic host time. The hold feeds a stationary timestamp into the mix, and cue maps the explicit start using that mix's offset. The replacement therefore starts in the future on the held clock. Step the panel through the crossover and the old show can fade before the replacement starts instead of both fades starting together.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: crossover uses two clocks that diverge under a panel hold
- confidence: sure

## The wall drift check skips the output of the measured bulk read
- where: apps/stress/src/scenarios/kiosk/scenario.ts:83 (drift)
- scenario: At frame 3,100 the headless runner has just called read, which supplies the wall's gain and color columns from pull. The drift check calls probe again for each sampled wall tile and compares those new results with the fresh mix. An incorrect gain or color in the bulk output can therefore go unreported when the corresponding single-subject probe is correct. The hourly comparison should validate the sampled values actually delivered by read.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: checkpoint resamples through a separate read path
- confidence: sure

## Files read

apps/stress/src/scenarios/kiosk/pattern.ts
apps/stress/src/scenarios/kiosk/scenario.ts
apps/stress/src/scenarios/kiosk/view.ts

<!-- done: 2 findings, files read: 3 -->
