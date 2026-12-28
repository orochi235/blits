## Home's muted voices contribute again during reverse playback
- where: site/src/explainers/kit/player.ts:394 (Player.reverse)
- scenario: In Home, turn Wave off partway through a run and let boomerang playback cross that toggle time on the return. Reverse playback restores the earlier nonzero weight from tape, and follow only reapplies switches after an external seek. The wave appears again while its toggle still says off. The same mismatch occurs in reverse when a voice is switched back on.
- evidence: read
- severity: medium
- size: design
- cause: reverse playback bypasses the persistent voice switches
- confidence: sure

## The debugger's end mark moves away from the explainer's endpoint at non-unit rates
- where: site/src/explainers/kit/player.ts:340 (Player.sync)
- scenario: Set the Voice explainer to 2× in the debugger before its scheduled fade, which is when the player announces the end. If 400 mix milliseconds remain at announcement, the mark is scheduled 400 host milliseconds ahead, which maps to 800 mix milliseconds at that rate. The explainer reaches its duration before the debugger's end mark. The fixed-sampling step path makes the same unit conversion at line 528.
- evidence: read
- severity: medium
- size: design
- cause: remaining mix time is added directly to a host timestamp
- confidence: sure

## Scrubbing a hidden interval reports the last visible sync as the scrub position
- where: site/src/explainers/kit/player.ts:237 (Player.seekFrame)
- scenario: Scrub Time's hidden-tab explainer from the start into the middle of its configured hidden interval. The player constructs the requested hidden frame, but returns the time of the last synced frame because there is no clock sample at the hidden frame. Playhead uses that returned time for its position, so it jumps back to the edge of the hidden interval while the drawing already shows a hidden frame.
- evidence: read
- severity: medium
- size: function
- cause: missing hidden-frame clock sample is treated as a failed seek
- confidence: sure

## Resuming after a scrub into a hidden interval can count time before playback started
- where: site/src/explainers/kit/player.ts:288 (Player.sync)
- scenario: Leave Time paused after mounting, scrub into its simulated hidden interval, then press Play. The last mix timestamp comes from fixed sampling during the scrub. The first browser frame sets lastRaf and returns hidden without syncing. The next browser frame subtracts that synthetic mix timestamp from the browser timestamp, treating time before playback as part of the simulated gap. With a few seconds spent paused this can jump straight past the return from hiding.
- evidence: read
- severity: medium
- size: function
- cause: elapsed gap computed across the sampling and browser timestamp origins
- confidence: sure

## A forward scrub through Time's hidden interval can miss its requested frame
- where: site/src/explainers/kit/player.ts:510 (Player.step)
- scenario: From the start of Time's hidden-tab comparison, scrub the rebased twin to two samples after the return from hiding. At the first visible sample, the scene rebases and the mix correctly keeps the same time, but step treats it as a debugger hold and leaves reached before the gap. The next sample moves, and the held recovery branch runs the same rebase again because the event still falls after reached. The second rebase holds the clock at the next sample, so step follows the preceding sample and stops the scrub there.
- evidence: read
- severity: medium
- size: function
- cause: a scene-induced rebase is mistaken for a rejected sync
- confidence: sure

## A scrub into unplayed time stops after one sample at a debugger-adjusted rate
- where: site/src/explainers/kit/player.ts:515 (Player.step)
- scenario: Play an explainer to 100 ms, change its mix rate to 2× in the debugger, then scrub to 1 s of unplayed score. Each fixed step adds one frame of host time. The first step advances the mix by two score frames, so the player follows that landing and ends the seek loop. The scrub stops near 133 ms instead of reaching 1 s. At half speed the same check stops when a step lands within its starting frame.
- evidence: read
- severity: medium
- size: function
- cause: fixed host-time sampling assumes unit mix rate
- confidence: sure

## Files read

site/src/explainers/kit/inert.ts
site/src/explainers/kit/player.ts
site/src/explainers/kit/release.ts
site/src/explainers/kit/voice-switches.ts

<!-- done: 6 findings, files read: 4 -->
