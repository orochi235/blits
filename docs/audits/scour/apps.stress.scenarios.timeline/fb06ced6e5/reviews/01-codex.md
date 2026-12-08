## The browser timeline runs at the display's frame rate
- where: apps/stress/src/scenarios/timeline/scenario.ts:54 (step)
- scenario: Select the timeline on a 120 Hz display. The page calls step once per animation frame, and each call advances the host timestamp by 16.67 ms. The reel and its ramps therefore advance roughly twice as fast in wall time as on a 60 Hz display. The interactive demo should sync to the frame's host timestamp while the CLI can continue using synthetic timestamps for repeatable stress runs.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: synthetic stress timestamps used for interactive playback
- confidence: sure

## The playhead reports zero when the reel has moved before zero
- where: apps/stress/src/scenarios/timeline/build.ts:153 (playhead)
- scenario: Take a forward mix-time seek while the reel is close to the head and running backward. The seek can carry the reel clock below zero before the next frame's head guard. The tracer freezes at its first key and the readout and checkpoint record zero, so the checker compares a negative reel position against a fresh timeline at zero. The reel handle exposes its clock directly through elapsed.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/scenario.ts
- size: function
- cause: finite frozen cue used as clock readout
- confidence: sure

## The checkpoint comparator accepts infinity in place of finite output
- where: apps/stress/src/scenarios/timeline/scenario.ts:21 (same)
- scenario: If a fresh run produces a finite clip position and a live run produces positive infinity, both the absolute difference and relative tolerance are infinity. The less-than-or-equal check accepts the corrupt live value and emits no failure. Opposite-sign infinities also compare equal.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: relative tolerance used on nonfinite values
- confidence: sure

## Reference playback changes its cadence at every checkpoint
- where: apps/stress/src/scenarios/timeline/scenario.ts:78 (check)
- scenario: If two retained checkpoints are 20 ms apart, the nominal 60 Hz and 61 Hz references both sync in two 10 ms increments. The checker treats their agreement as evidence about different frame rates, although neither took its nominal frame step and both took identical syncs. Each checkpoint gap is repartitioned this way, so the reported frame rates do not describe the tested schedules.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: checkpoint-aligned subdivisions replace the nominal frame grid
- confidence: sure

## Playback continues advancing during a whole-mix scrub
- where: apps/stress/src/scenarios/timeline/script.ts:121 (act)
- scenario: Start a 20-frame scrub by −100 ms at 1×, with no other controls changing. Each scrub frame seeks back 5 ms and then step advances the mix by about 16.67 ms, so the mix moves forward overall instead of scrubbing backward. Syncs also replay calls between scrub positions. The repository's demo rules require skipping sync during a mix scrub and rebasing on resume.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/scenario.ts
- size: function
- cause: scrub state does not gate frame sync
- confidence: sure

## A new shuttle command can leave a reversal ramp running
- where: apps/stress/src/scenarios/timeline/script.ts:73 (direction), apps/stress/src/scenarios/timeline/script.ts:98 (apply)
- scenario: Ramp the reel from +1 to −1 over 1,400 mix ms. Issue a positive rate command after 300 mix ms, when reel.rate is still positive. The sign check skips the reel write, so it later reverses despite the latest command. A positive ramp command at the same point also leaves the old reversal in place.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: current ramp speed mistaken for commanded direction
- confidence: sure

## Legal history eviction is reported as a seek failure after rewinding
- where: apps/stress/src/scenarios/timeline/script.ts:47 (seek)
- scenario: Play to mix time 80,000 ms, then rewind to 30,000 ms. The mix has already discarded history before 20,000 ms. A later back-seek to 10,000 ms correctly throws, yet the editor reports a defect because it computes the lower bound as 30,000 − 60,000. The mix exposes its actual seekable lower bound as horizon.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: rolling history estimate ignores the retained high-water floor
- confidence: sure

## A large clip count can throw while drawing
- where: apps/stress/src/scenarios/timeline/view.ts:15 (draw)
- scenario: Raise the browser's timeline size to 1000, producing 300,000 positions. Spreading the array into Math.max exceeds browser call-argument limits, throws, and prevents the animation callback from scheduling the next frame. The maximum can be computed without passing each position as a call argument.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unbounded spread into a function call
- confidence: sure

## Clip bars paint over neighboring clip rows at the default size
- where: apps/stress/src/scenarios/timeline/view.ts:25 (draw)
- scenario: With 300 clips on a 400 px canvas, a clip row is about 1.33 px high. An active clip paints an 8 px bar starting 4 px above its row, so several inactive neighbors look occupied and a later active clip can overpaint an earlier clip's bar. The first row's bar also clips at the top of the canvas.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed bar offset and minimum height exceed row bounds
- confidence: sure

## Files read

apps/stress/src/scenarios/timeline/build.ts
apps/stress/src/scenarios/timeline/scenario.ts
apps/stress/src/scenarios/timeline/script.ts
apps/stress/src/scenarios/timeline/view.ts

<!-- done: 9 findings, files read: 4 -->
