## Bounded glow flashes at each default playback wrap
- where: apps/playground/src/blits/presets/bounded-glow.ts:7 (c)
- scenario: Play the preset with Loop enabled and leave the pointer still. Just before 4,000 ms the first dot's 1,500 ms shimmer is near phase 2/3, but the next lap resets it to phase 0. Dots with positive stagger also briefly revert to the default opacity of 1 until their delays expire. A continuous shimmer should cross the playback boundary at matching opacities.
- evidence: read
- severity: low
- fix:
- size: function
- cause: composition length and stagger startup do not preserve shimmer phase across laps
- confidence: sure

## The anchors preset's earliest-end example starts 100 ms after the winning voice ends
- where: apps/playground/src/blits/presets/anchors.ts:64 (c)
- scenario: Play the unedited preset. Glint ends at 700 ms and intro at 1,200 ms. The comment says either waits for whichever voice ends first, but its glint branch adds 100 ms, so either starts at 800 ms. The example should describe the offset or start when the first voice ends.
- evidence: read
- severity: low
- fix:
- size: line
- cause: example comment omits the offset on the tag query
- confidence: sure

## The logo's rainbow jumps backward at the score loop boundary
- where: apps/playground/src/blits/presets/logo.ts:90 (c)
- scenario: Select replay for backward seeks, set hover to 1, and let the loop cross 24,000 ms. Replay retains the slider value, but the composition wraps while the 2,500 ms rainbow cue is 1,500 ms into its pass. The color sweep restarts near phase 0 from phase 0.6 instead of continuing smoothly.
- evidence: read
- severity: low
- fix:
- size: line
- cause: rainbow period does not divide the composition length
- confidence: likely

## Files read

apps/playground/src/blits/presets/anchors.ts
apps/playground/src/blits/presets/backward.ts
apps/playground/src/blits/presets/blend.ts
apps/playground/src/blits/presets/bounded-glow.ts
apps/playground/src/blits/presets/crossfade.ts
apps/playground/src/blits/presets/fold-rules.ts
apps/playground/src/blits/presets/freeze-handover.ts
apps/playground/src/blits/presets/index.ts
apps/playground/src/blits/presets/logo.ts
apps/playground/src/blits/presets/marks-hits.ts
<!-- done: 3 findings, files read: 10 -->
