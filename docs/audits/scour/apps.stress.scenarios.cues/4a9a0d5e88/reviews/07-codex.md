## Holding the cues mix in the panel makes the benchmark report false failures
- where: apps/stress/src/scenarios/cues/scenario.ts:163 (step)
- scenario: Open the browser benchmark with `?s=cues&panel` and hold the cues mix during its opening GO fade. The panel holds mix time steady, but the browser keeps supplying increasing frame indices and `verify` advances the reference through the fade. The desk records the resulting disagreement as an engine failure and keeps it after the hold is released. A panel hold should allow inspection without invalidating the benchmark's comparisons.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenarios/cues/scenario.ts
- size: design
- cause: the reference and workload advance on browser frame indices while the panel can independently stop mix time
- confidence: sure

## Seeking the cue desk loses the recorded manual fader levels
- where: apps/stress/src/scenarios/cues/scenario.ts:43 (cueDesk)
- scenario: Run the generated show until a group fader has illuminated fixtures, then use the panel timeline to seek to a frame during that fader move. The fader values are external `level()` inputs, and the mix enables tape history without enabling input history. The tape therefore cannot restore the fader level read at the target frame. On fixtures where the preset wins the max blend, the recalled stage should show the fader contribution that was visible at that frame.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/cues/scenario.ts
- size: line
- cause: input history disabled for the fader weight signals
- confidence: sure

## The cue bars grow downward on a short canvas
- where: apps/stress/src/scenarios/cues/view.ts:18 (draw)
- scenario: With the stress page in a 45 CSS px high viewport, such as with docked developer tools, the canvas's `60vh` rule leaves 25 px of client height after its borders. The drawing sets `top = 8` and `bottom = 3`. A full-level bar extends downward from the same baseline that shorter bars extend from, and the group strip overlaps the fixtures. The layout should fit the available height or omit the strip when it cannot fit.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/cues/view.ts
- size: function
- cause: fixed vertical insets exceed the available canvas height
- confidence: sure

## Files read

apps/stress/src/scenarios/cues/model.ts
apps/stress/src/scenarios/cues/scenario.ts
apps/stress/src/scenarios/cues/script.ts
apps/stress/src/scenarios/cues/view.ts

<!-- done: 3 findings, files read: 4 -->
