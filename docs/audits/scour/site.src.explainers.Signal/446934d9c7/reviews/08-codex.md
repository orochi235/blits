## Signal plots its live samples against an earlier frame time
- where: site/src/explainers/Signal.tsx:68 (Signal)
- scenario: Play on a display whose frame timestamps fall between the kit's 60 Hz grid points, or scrub to a fractional frame. The player records the current sample at the actual elapsed time, but Signal ends the chart at the floored grid time. The chart clips the newest sample past its right edge, so the trace at “now” can disagree with the adjacent lamp, especially at a gate transition. The same time mismatch skips the endpoint fade at line 35 when the window loses focus. The chart window and endpoint fade should use the time of the current sample.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: grid time used for timestamped samples
- confidence: sure

## Score's latest selectable cut can miss line 2 during live playback
- where: site/src/explainers/Score.tsx:26 (lastCut)
- scenario: At the default tempo of 160 and lag of 0, select the last finite cut, 11150 ms. The natural fade starts at 11160 ms. If a live frame advances the playhead from 11120 to 11160 ms, the player runs the cut only after syncing that frame, and the event calls fade() at the current mix time rather than its scheduled time. The line has already reached its natural fade, so the advertised cut cannot bring the answer in early. The finite cut should take effect at the selected time even when a browser frame skips it.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/cut.ts, site/src/explainers/score/song.ts
- size: function
- cause: cut applied after the accepting sync
- confidence: sure

## Files read

site/src/explainers/Channel.tsx
site/src/explainers/Score.tsx
site/src/explainers/Signal.tsx
site/src/explainers/signal/scene.ts

<!-- done: 2 findings, files read: 4 -->
