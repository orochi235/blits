## A short canvas draws fixtures upside down
- where: apps/stress/src/scenarios/cues/view.ts:18 (draw)
- scenario: Run the stress page in a window or embed with a 40 CSS pixel viewport height. The canvas is at most 24 pixels high under the page's 60vh rule. The fixture baseline falls above its 8-pixel top, and a nonzero level produces a negative-height bar that grows down from the baseline. The layout should shrink or omit the strip when it cannot fit.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/cues/view.ts
- size: function
- cause: fixed vertical insets exceed canvas height
- confidence: sure

## A GO at frame zero starts early in the reference
- where: apps/stress/src/scenarios/cues/model.ts:93 (step)
- scenario: Use the one-fixture cueDesk setup from apps/stress/test/cues.test.ts with a 320 ms fade to hue 100 and schedule its first GO at frame 0. The Scenario contract starts stepping at frame 0, and blits starts a voice cued before the first sync at mix time 0. The reference instead starts the fade at −16.67 ms and expects hue about 5.21 on the first frame, producing a false failure and shifting any follows in that chain early.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/cues/model.ts
- size: line
- cause: assumes frame zero has a previous sync
- confidence: sure

## Pausing the cue desk in the browser panel still consumes operator actions
- where: apps/stress/src/scenarios/cues/scenario.ts:163 (step)
- scenario: Open the stress page with ?s=cues&panel, pause the mix before its first GO at frame 60, and leave it paused through that frame. The panel hold keeps mix time still, while the page continues calling step with increasing frame indices. The desk consumes the scheduled GO and updates its counters at the held time, and the reference advances as if the mix were playing. On resume the desk has already consumed the button press that belonged at the later show time.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/cues/scenario.ts, apps/stress/src/main.ts
- size: design
- cause: operator script advances on host frames during a mix hold
- confidence: sure

## Files read

apps/stress/src/scenarios/cues/model.ts
apps/stress/src/scenarios/cues/scenario.ts
apps/stress/src/scenarios/cues/script.ts
apps/stress/src/scenarios/cues/view.ts

<!-- done: 3 findings, files read: 4 -->
