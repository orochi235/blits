## A delayed animation frame silently discards playback time
- where: site/src/explainers/kit/playhead.ts:85 (Playhead.sync)
- scenario: Leave a playing explainer focused while the main thread is blocked for 1.2 seconds. The next animation frame calls halt and rebases the player, dropping the elapsed time instead of letting the mix advance by it. Explicit pauses already clear the timestamp, so this also treats a stall during uninterrupted playback as a pause.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.test.ts
- size: line
- cause: frame-gap heuristic substitutes for explicit pause state
- confidence: sure

## Setting the debugger rate to zero during a boomerang jumps to the start
- where: site/src/explainers/kit/playhead.ts:95 (Playhead.sync)
- scenario: While a boomerang is halfway back, set its mix rate to zero in the debugger. The reverse sync holds at the current time, but the strict negative-rate check rejects that result, seeks to zero, and writes the old forward rate. The pose should stay put until the debugger resumes the mix.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/playhead.test.ts
- size: function
- cause: zero rate treated as exhaustion of reverse history
- confidence: sure

## A boomerang drops the frame interval immediately after turning backward
- where: site/src/explainers/kit/playhead.ts:128 (Playhead.sync)
- scenario: On a regular 60 Hz display, let a boomerang cross its end. The turn seeks to the reflected position and sets a negative rate, but leaves Player's rebase pending. The next animation frame rebases and anchors there, so the pose repeats for an extra frame before moving backward. The turn should anchor the reverse clock on the frame that turns it.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/playhead.test.ts
- size: line
- cause: reverse turn leaves the seek's pending rebase for the next frame
- confidence: sure

## A boomerang loses elapsed time when a frame crosses its start
- where: site/src/explainers/kit/playhead.ts:101 (Playhead.sync)
- scenario: With playback at normal speed, a reverse frame starts 5 ms from the beginning and the next animation frame comes 17 ms later. Playback lands at zero and starts a fresh forward interval there, losing the 12 ms beyond the turn. The end turn carries its overshoot into the next leg, and the start turn should do the same.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts, site/src/explainers/kit/playhead.test.ts
- size: function
- cause: start turn discards the reverse clock's overshoot
- confidence: sure

## Playing a loop from a fractional endpoint wraps on the first resumed frame
- where: site/src/explainers/kit/playhead.ts:114 (Playhead.sync)
- scenario: Set the Score explainer to a tempo whose duration falls between sample frames, pause, scrub to the end, and resume in Loop mode. The seek puts the mix on the next sample but labels the playhead with the exact end. The first resumed sync advances no time, yet its sample time is above the end, so the loop wraps immediately with a head start equal to the rounding difference. A resume with no elapsed time should keep the end pose.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/playhead.test.ts
- size: function
- cause: rounded endpoint compared with the unrounded duration
- confidence: sure

## The comparison twin drifts when the debugger changes the main run's speed
- where: site/src/explainers/kit/players.ts:44 (usePlayers)
- scenario: On the Hide Tab explainer, set the main mix's rate to 2 in the panel. The twin keeps advancing at rate 1 on the same host timestamps, so the two runs enter the simulated hidden window at different times and can be on different legs of the boomerang. They should compare the same point in the run while retaining separate mix clocks for the rebase comparison.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/playhead.ts
- size: design
- cause: twin playback follows browser timestamps independently of the main playhead
- confidence: sure

## Scene options accept a listing choice the kit always overrides
- where: site/src/explainers/kit/scene.ts:37 (Scene.options)
- scenario: Return `{ listed: false }` from a scene's options to hide its mixes from the panel. The declared type accepts the engine's listing option, but Player always spreads its own listing choice afterward, so an interactive run still registers every mix. The scene API should reject the option if listing belongs to the player.
- evidence: read
- severity: low
- fix:
- size: design
- cause: kit-owned listing flag remains in the scene's options type
- confidence: sure

## Settling the Role explainer multiplies voices that should blend in one role
- where: site/src/explainers/kit/settle.ts:173 (settled)
- scenario: Leave the Role explainer on its default Mul channel with Same role checked, then switch windows halfway through the handover. At full visibility the two 0.06 contributions blend inside the role to 0.06. As soon as settling starts, the focused pose is rebuilt as the product of two separately faded solo contributions, jumping toward 0.281 instead of fading smoothly from 0.06 toward rest. The comparison pose, which actually uses independent voices, is scaled as a single folded value.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx, site/src/explainers/kit/player.ts, site/src/explainers/kit/settle.test.ts
- size: design
- cause: manual multiplicative fold uses ledger focus as a substitute for voice grouping
- confidence: sure

## Files read

site/src/explainers/kit/ledger-rows.ts
site/src/explainers/kit/players.ts
site/src/explainers/kit/playhead.ts
site/src/explainers/kit/scene.ts
site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts

<!-- done: 8 findings, files read: 6 -->
