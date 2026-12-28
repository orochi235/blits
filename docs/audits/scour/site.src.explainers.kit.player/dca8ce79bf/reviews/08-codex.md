## The boomerang undoes a live voice toggle while the checkbox stays off
- where: site/src/explainers/kit/player.ts:404 (Player.reverse)
- scenario: In Home, turn off an enabled ledger voice partway through a run, then let the default boomerang cross that point on its way back. The tape restores the voice's earlier nonzero weight on the main and solo mixes. The reverse sync is owned by the player, so it never sets the flag that makes follow() reapply the switch. The contribution comes back while the checkbox remains off.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/voice-switches.ts
- size: design
- cause: persistent UI choice stored as a replayable weight write
- confidence: sure

## The first resumed Signal frame samples the previous host input after a debugger wake
- where: site/src/explainers/kit/player.ts:334 (Player.sync)
- scenario: Hold Signal in the debugger just before a square-wave edge and release it so the first accepted sync crosses the edge. While held is set, Player skips beforeSync before syncing and writes the new level only afterward. The slew and gate advance across the accepting frame using the old input, unlike an ordinary playback frame at the same time.
- evidence: read
- severity: low
- size: function
- cause: beforeSync runs after the accepting sync
- confidence: likely

## Forward scrubbing advances at the debugger's playback rate instead of seeking to the requested time
- where: site/src/explainers/kit/player.ts:508 (Player.step)
- scenario: Set a Time explainer mix to half speed in the debugger, then drag the timeline forward into unplayed time. Each synthetic step adds one FRAME of host time, so the mix advances only half a score frame. The frame mismatch makes step() return false and stops at() on the first iteration. seekFrame() reports that early landing instead of reaching the scrub target.
- evidence: read
- severity: medium
- size: design
- cause: scrub simulation assumes unit playback rate
- confidence: sure

## The end marker is scheduled at the wrong mix time at non-unit rates
- where: site/src/explainers/kit/player.ts:339 (Player.sync)
- scenario: Enable a fade in Voice, set the mix to half speed in the debugger before it reaches the fade, then play through it. When the end marker is first announced after the fade, Player adds the remaining score milliseconds directly to the host timestamp. At half speed, that host interval advances the mix by only half the remaining score time, so the panel's end marker is early. The fixed-step path makes the same conversion.
- evidence: read
- severity: low
- size: function
- cause: score duration treated as host duration
- confidence: sure

## Files read

site/src/explainers/kit/inert.ts
site/src/explainers/kit/player.ts
site/src/explainers/kit/release.ts
site/src/explainers/kit/voice-switches.ts

<!-- done: 4 findings, files read: 4 -->
