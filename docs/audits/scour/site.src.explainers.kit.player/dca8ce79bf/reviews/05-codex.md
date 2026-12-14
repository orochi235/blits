## Boomerang playback uses a second clock on the return leg
- where: site/src/explainers/kit/playhead.ts:83 (Playhead.sync)
- scenario: Let an explainer reach its end in boomerang mode. The return leg derives elapsed time from browser timestamps and seeks on every frame, so the playhead drives the mix from its own clock instead of following the mix's clock and rate as CLAUDE.md requires.
- evidence: read
- severity: medium
- size: design
- cause: reverse playback driven by host timestamp deltas
- confidence: sure

## A long frame can push the loop start out of the tape before wrapping
- where: site/src/explainers/kit/playhead.ts:94 (Playhead.sync)
- scenario: In loop mode near the end of an explainer, stall the browser main thread for more than the player's one-second history margin. The next sync advances the mix beyond the end before calculating the wrapped time. For a stall long enough that the wrapped target is earlier than the new horizon, the rewind lands on the oldest retained frame instead of the wrapped target. Subsequent wraps can keep landing near or past the end as the horizon advances.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: overshoot committed before the loop boundary is handled
- confidence: sure

## Once playback can finish with a pose from past the advertised end
- where: site/src/explainers/kit/playhead.ts:105 (Playhead.sync)
- scenario: Play a scene with motion through its end in once mode, then let a dropped frame carry it noticeably past the end. The slider clamps to duration while the returned pose is sampled at the late timestamp. Scrubbing to End on the same run instead shows the terminal sample.
- evidence: read
- severity: medium
- size: function
- cause: endpoint clamps the slider only
- confidence: sure

## The twin playhead runs its own clock and repeat cycle
- where: site/src/explainers/kit/players.ts:44 (usePlayers)
- scenario: Open the missing-frames comparison in Time and seek or hold the main mix in the debug panel during playback. The twin has an independent Playhead, and the RAF in Explainer.tsx syncs both separately. The main follows the panel move while the twin continues on its previous timeline, so the two poses can represent different score times and wrap at different moments. The Players contract says the twin follows the main.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx
- size: design
- cause: independent live timing for a comparison follower
- confidence: sure

## Resuming after a scrub into the hidden interval uses the previous playback timestamp
- where: site/src/explainers/kit/player.ts:269 (Player.sync)
- scenario: Play the Time explainer past the shaded hidden interval, scrub back into the interval, and press Play. The rewind updates sampleAt and k but leaves lastRaf from the later visible frame. The hidden-resume branch measures elapsed against that old RAF and the rewound mix timestamp, so the first resumed frame can spend the entire remaining hidden interval immediately. Resuming should keep the part of the gap before the scrub position.
- evidence: read
- severity: medium
- size: function
- cause: stale RAF timestamp used to recover hidden progress after a seek
- confidence: sure

## A paused debugger seek can write the wrong input into the signal trace
- where: site/src/explainers/kit/player.ts:541 (Player.follow)
- scenario: Play the Signal explainer until its input changes, pause, and seek its mix back in the debugger. The poses are read from the sought mix state, but follow discards the old record at that frame and calls record again. The Signal scene records its input from the closure last written by beforeSync, so the replacement point combines the current host input with historical output.
- evidence: read
- severity: medium
- fix: site/src/explainers/signal/scene.ts
- size: function
- cause: historical record rebuilt from live host state
- confidence: sure

## Hidden frames can consume after-sync events without running them
- where: site/src/explainers/kit/player.ts:287 (Player.sync)
- scenario: Use the post-sync marker event pattern in player.test.ts with a 300 ms event and its hidden interval from 200 to 400 ms. Playback through 300 ms advances reached even though the frame returns before syncing or running the post-sync phase. When the tab is visible again, due excludes the event as already reached. Fixed-frame playback has the same ordering in step.
- evidence: read
- severity: medium
- size: design
- cause: one reached cursor for pre-sync and accepted post-sync events
- confidence: sure

## Releasing a held signal mix samples the old input before writing the new one
- where: site/src/explainers/kit/player.ts:298 (Player.sync)
- scenario: Hold the Signal explainer's mix in the panel while its live playhead is running, then release across an input change. On the first advancing frame treated as held, the mix syncs before beforeSync. Its slew and gate sample the previous host input while record reports the newly written input. The scene contract supplies the input before the frame sync. The same order occurs in step.
- evidence: read
- severity: medium
- size: design
- cause: held-frame input deferred until after clock acceptance
- confidence: likely

## Live playback can stop or wrap before the terminal event runs
- where: site/src/explainers/kit/playhead.ts:96 (Playhead.sync)
- scenario: Use the terminal-course scene from player.test.ts, with an event at 1002 ms and a duration of 1005 ms. A live RAF arriving at score time 1005 ms samples the 1000 ms frame because Player.sync floors the planned time. Once playback ends on that frame, and loop playback can wrap from it, so the final weight change never runs. Scrubbing to End deliberately requests the next sample and runs that event.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: repeat boundary uses continuous time while event dispatch uses sampled time
- confidence: sure

## A pre-sync fade is backdated to the last RAF across a dropped frame
- where: site/src/explainers/kit/player.ts:285 (Player.sync)
- scenario: In Fade, leave the default fade call at 2600 ms and miss RAFs from score time 2400 ms to 2800 ms. The event is selected on the 2800 ms frame but fade() still sees the mix at 2400 ms. Its fade-out is already 400 ms old at the next draw instead of 200 ms, and the sampled fade curve differs from a run without dropped frames.
- evidence: read
- severity: medium
- fix: site/src/explainers/blending/Fade.tsx
- size: function
- cause: event selected at the new sample executes against the outgoing clock
- confidence: sure

## Files read

site/src/explainers/kit/inert.ts
site/src/explainers/kit/player.ts
site/src/explainers/kit/players.ts
site/src/explainers/kit/playhead.ts

<!-- done: 10 findings, files read: 4 -->
