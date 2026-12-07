## Controls are clipped on narrow phones
- where: apps/fireworks/src/app.css:65 (.controls)
- scenario: On a 320 CSS-pixel viewport the launch button, auto label, speed slider, and readout share one nonwrapping row with three 16px gaps. Their minimum widths exceed the available 288px, and the root clips the centered row, leaving controls partially off-screen.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: nonwrapping controls in a clipped viewport
- confidence: sure

## The firework particles keep their future state after a backward seek
- where: apps/fireworks/src/sky.ts:102 (render)
- scenario: Seek from just after a bloom back to before it. The mix restores the earlier voices, but the existing particles remain at the later positions and ages. While paused there they stay visible, and resuming across the bloom can emit a second burst over the first. Particle motion and fades advance in an external frame-stepped simulation, so the panel cannot seek them as required by CLAUDE.md.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/frame.ts, apps/fireworks/src/main.ts, apps/fireworks/src/show.ts
- size: design
- cause: particle simulation state independent of mix history
- confidence: sure

## The demo keeps running when its window loses focus
- where: apps/fireworks/src/main.ts:113 (frame)
- scenario: Start the show and focus another window while the fireworks page remains visible. The unconditional RAF chain keeps advancing the show and launching and playing shells. No focus or hold handling stops it as CLAUDE.md requires, and the frame-gap heuristic cannot detect a blur while frames keep arriving.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/frame.ts
- size: function
- cause: self-scheduling frame loop with no focus lifecycle
- confidence: sure

## A fast frame advances the mix farther than it ages the sparks
- where: apps/fireworks/src/frame.ts:18 (createFrame)
- scenario: Run at 2× and hit a 180ms main-thread stall. The frame gap is below the rebase cutoff, so the mix advances about 360ms, but the existing particles advance at most 250ms. Repeated stalls accumulate visibly late trajectories and fades relative to the shell cues.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/sky.ts
- size: function
- cause: applying a wall-time cutoff to elapsed mix time
- confidence: sure

## Auto launch can skip a whole pass's beat
- where: apps/fireworks/src/show.ts:98 (pace)
- scenario: At 2×, a frame immediately before a pass's beat can be followed by a frame in the next pass after a stall under 250ms. The patch step checks only the new pass, so the old beat is never sent and no shell launches for it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sampling only the current pass without checking crossed beats
- confidence: sure

## Booked bangs and crackles survive seeks and timing changes
- where: apps/fireworks/src/main.ts:56 (driveSound take callback)
- scenario: Pause with the panel or seek back just after the Tone driver books a bang in its 150ms lookahead. The booker can invalidate the hit, but the callback returned no cancellation, so the original bang still plays at its old audio time. A retimed hit may also play at its new time, letting the audience hear it twice.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/sound.ts
- size: design
- cause: irreversible audio scheduling in a cancellable booking callback
- confidence: sure

## Silent blooms can exhaust the whistle pool
- where: apps/fireworks/src/launch.ts:91 (tend)
- scenario: With auto disabled, launch six shells quickly and wait until they have all reached their blooms, about 1.1 seconds later. Launch a seventh shell before the first blooms finish at 2 seconds. It rises silently even though all six oscillators are silent, because flights reserve them until the bloom handle is done. A seek directly into a bloom can also reserve an oscillator that the bloom never drives.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/show.ts
- size: function
- cause: whistle lifetime follows the bloom handle
- confidence: sure

## The speed slider tracks its ramp on a separate clock
- where: apps/fireworks/src/main.ts:93 (rate input callback)
- scenario: Move the speed slider and stall the page for more than 250ms before the next frame. createFrame rebases the mix so that gap does not advance its ramp, but the performance.now deadline expires anyway and showRate pulls the thumb back toward the old rate while the ramp is still playing. The independent deadline also violates the demo clock rule in CLAUDE.md.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wall-clock deadline for a mix-controlled ramp
- confidence: sure

## Speed changes made before starting the show are ignored
- where: apps/fireworks/src/main.ts:92 (rate input callback)
- scenario: The enabled speed slider can be set to 2× before clicking Start the show or while audio is resuming. The listener is installed only after audio resumes and startup never reads the chosen value, so the first frame replaces it with 1× and starts the show at the wrong speed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: enabled control before listener initialization
- confidence: sure

## Removing a rising shell can leave its whistle sounding
- where: apps/fireworks/src/launch.ts:51 (silence)
- scenario: Stop a rising shell through its owner in the panel, or seek from mid-rise to before its launch. Once the bloom handle is done or absent, tend detaches the whistle before sound.write can drive its gain to zero. The Tone driver's detach holds the audio parameter at its current value. If the whistle had audible gain, its oscillator keeps sounding until the pooled whistle is driven again.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/sound.ts
- size: function
- cause: returning an oscillator whose gain is held above zero
- confidence: sure

## The speed slider cannot show a paused or reverse mix rate
- where: apps/fireworks/src/main.ts:99 (showRate)
- scenario: Pause the mix in the panel. The output shows 0.00×, but assigning 0 to the range input clamps its thumb to the minimum of 0.1×. Reverse rates also clamp to that endpoint, so the readout and slider represent different speeds.
- evidence: read
- severity: low
- fix: apps/fireworks/index.html
- size: function
- cause: range limits exclude rates accepted by the mix
- confidence: sure

## Files read
apps/fireworks/src/app.css
apps/fireworks/src/frame.ts
apps/fireworks/src/launch.ts
apps/fireworks/src/main.ts
apps/fireworks/src/show.ts
apps/fireworks/src/sky.ts
apps/fireworks/src/sound.ts

<!-- done: 11 findings, files read: 7 -->
