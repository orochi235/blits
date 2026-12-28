## Resuming after a hidden-tab scrub counts host time from the wrong run
- where: site/src/explainers/kit/player.ts:288 (Player.sync)
- scenario: Scrub the Time explainer into its simulated hidden interval and press Play. The seek leaves the mix at the last visible sample. Resume subtracts that sample's timestamp from the last live RAF timestamp, which can be from later in the run or from a different host-time origin after fixed-frame sampling. It counts that difference as the hidden time already elapsed, so the tab can become visible immediately and the sweep can jump ahead. Resume should carry only the hidden time up to the scrub position.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stale RAF timestamp used after a seek
- confidence: sure

## The debugger end mark lands early or late at non-unit speed
- where: site/src/explainers/kit/player.ts:340 (Player.sync)
- scenario: Set an explainer's mix rate to 0.5 in the debugger before the end mark is placed, for example before Mix's scheduled mute. The player adds the remaining explainer milliseconds directly to the host timestamp passed to announce. At half speed that host interval advances the mix by only half the remaining time, so the mark appears before the explainer ends.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mix-time remainder used as host-time delay
- confidence: sure

## Boomerang playback can turn a disabled voice back on
- where: site/src/explainers/kit/player.ts:404 (Player.reverse)
- scenario: Switch Wave off on Home partway through forward playback and let the default boomerang play back past the toggle time. Reverse sync seeks the tape to a frame where Wave still had weight. Because the seek is player-owned, it does not set sought, and follow only restores switches when sought is set. Wave contributes again while the checkbox still says it is off. The same path can undo switching a voice back on.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/voice-switches.ts
- size: design
- cause: live switch choices stored as replayable weights
- confidence: sure

## Slowing the mix makes a forward scrub stop before its target
- where: site/src/explainers/kit/player.ts:514 (Player.step)
- scenario: Use the debugger to set an explainer to half speed, pause the explainer, and click forward on its timeline into unplayed time. The first fixed step adds one host frame, which advances the mix by only half an explainer frame. step follows the mix and returns false, at stops, and seekFrame cannot make the fractional correction because the requested frame was never reached. The scrub lands near its starting time while playback at that speed otherwise works.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed host steps assumed to advance exactly one score frame
- confidence: sure

## Scrubbing within a simulated hidden interval rounds the playhead backward
- where: site/src/explainers/kit/player.ts:237 (Player.seekFrame)
- scenario: Scrub the Time explainer to a point inside the hidden interval that lies between two 60 Hz samples. seekFrame returns the earlier sample's frame.t because a hidden frame has no saved mix timestamp. Playhead uses that snapped value as the reached time, so the timeline position differs from the point selected. The frame can keep its last visible pose while the playhead retains the exact requested time.
- evidence: read
- severity: low
- fix:
- size: line
- cause: hidden seek reports sample time as reached position
- confidence: sure

## Files read

site/src/explainers/kit/inert.ts
site/src/explainers/kit/player.ts
site/src/explainers/kit/release.ts
site/src/explainers/kit/voice-switches.ts

<!-- done: 5 findings, files read: 4 -->
