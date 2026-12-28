## Signal clips its newest live sample and can leave a settled lamp disagreeing with the trace
- where: site/src/explainers/Signal.tsx:68 (Signal)
- scenario: Play Steps across a jump on an ordinary browser frame between the player's 60 Hz grid times. Player.sync stamps the sample with the actual elapsed mix time, while Player.frame returns the grid time at or before it. The trace clips the new sample to the right of its "now" boundary even though the lamps already show it. If the window loses focus on that frame, the equality check at line 35 also misses that sample, so the trace never applies the settle fade that the Slewed and Gated lamps show. The plot should end at the latest sample's time and apply settling to that sample.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: trace and fade use grid time against actual sample timestamps
- confidence: sure

## A delayed browser frame makes the live Score cut later than its preview and duration
- where: site/src/explainers/Score.tsx:58 (scene)
- scenario: At 160 BPM and zero lag, set Cut line 2 at to 8350 ms. The fixed-step preview fades line 2 and its backing at the planned cut. If the browser misses frames around the cut, for example jumping from 8300 to 8500 ms, the live player syncs to the later time before dispatching the event. cutEvents ignores the scheduled time supplied to it and fades at the current mix time. The answer and later lines consequently start later than the preview and songMs predict for the same setting. The cut and its downstream anchors should use the same score time in live playback and preview.
- evidence: read
- severity: medium
- fix: site/src/explainers/score/cut.ts, site/src/explainers/kit/player.ts, site/src/explainers/score/song.ts
- size: design
- cause: after-sync fade executes at dispatch time while duration assumes scheduled time
- confidence: sure

## Files read

site/src/explainers/Channel.tsx
site/src/explainers/Score.tsx
site/src/explainers/Signal.tsx
site/src/explainers/signal/scene.ts

<!-- done: 2 findings, files read: 4 -->
