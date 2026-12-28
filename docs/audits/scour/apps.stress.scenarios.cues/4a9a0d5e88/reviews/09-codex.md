## A panel pause creates false cue verification failures
- where: apps/stress/src/scenarios/cues/scenario.ts:193 (verify)
- scenario: Open the stress page with `?panel` and pause the cue mix during a visible fade. The panel holds mix time, but the browser keeps calling step and verify with increasing frame indices. The reference advances the fade by FRAME_MS each frame while the mix stays at the held time. The comparison reports an engine failure and adds the affected columns to failed, suppressing later failures in those columns. A held or scrubbed frame should not be compared against the uninterrupted reference run.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/cues/model.ts
- size: design
- cause: verification assumes runner time and mix time always advance together
- confidence: sure

## Short canvases draw brighter fixture bars downward
- where: apps/stress/src/scenarios/cues/view.ts:18 (draw)
- scenario: Shrink the stress browser window to 45 CSS pixels tall. The canvas is 27 pixels tall and has a client height of 25 pixels, so bottom is 3 and top is 8. A full-level bar starts at y=8 and has height −5, which makes it grow down from the baseline at y=3. The fixture strip should reserve a nonnegative bar area or omit the strip when there is insufficient height.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed vertical margins exceed the available height
- confidence: sure

## Files read

apps/stress/src/scenarios/cues/model.ts
apps/stress/src/scenarios/cues/scenario.ts
apps/stress/src/scenarios/cues/script.ts
apps/stress/src/scenarios/cues/view.ts

<!-- done: 2 findings, files read: 4 -->
