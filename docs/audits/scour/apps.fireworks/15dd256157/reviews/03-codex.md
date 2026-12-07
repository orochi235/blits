## Seeking the show leaves existing particles at their pre-seek positions and ages
- where: apps/fireworks/src/frame.ts:17 (createFrame)
- scenario: Pause in the panel after a bloom and seek back to before launch. The particle system keeps drawing the old sparks in place because the frame supplies zero elapsed time. Seeking forward while paused likewise fails to age them to the new playhead. The displayed sparks should follow the mix history.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/main.ts, apps/fireworks/src/sky.ts
- size: design
- cause: incremental particle state outside the mix timeline
- confidence: sure

## A slow foreground frame is treated as a hidden tab
- where: apps/fireworks/src/frame.ts:13 (createFrame)
- scenario: A foreground stall of 300 ms occurs while a shell is rising. The next frame rebases and discards the interval just as it would for a hidden tab. Visibility, rather than frame duration, should determine whether the show was away.
- evidence: read
- severity: low
- size: function
- cause: visibility inferred from timestamp gap
- confidence: sure

## Particle aging falls behind the mix at fast playback
- where: apps/fireworks/src/frame.ts:18 (createFrame)
- scenario: At 2×, a 150 ms foreground frame advances the mix by 300 ms, but only 250 ms reaches the particle renderer. Repeated slow frames leave trails and blooms alive longer than the mix time they represent.
- evidence: read
- severity: medium
- size: line
- cause: host-gap threshold applied to rate-scaled time
- confidence: sure

## The show keeps running when its window loses focus
- where: apps/fireworks/src/main.ts:113 (frame)
- scenario: Focus another window while the fireworks remain visible. Animation frames keep arriving, auto-launches continue, and the oscillators and bursts keep playing. The demo's focus handling should settle it before stopping and rebase on return, as described in CLAUDE.md.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/frame.ts
- size: design
- cause: unconditional frame scheduling with no focus lifecycle
- confidence: sure

## A bang booked before a seek still plays at its old audio time
- where: apps/fireworks/src/main.ts:52 (start click handler, take callback)
- scenario: Seek to before a shell's launch after its bang enters the Tone driver's 150 ms lookahead but before playback. The original bang still sounds even though the shell has disappeared. The booker cancels future hits through their returned cancel callbacks, and this callback always returns undefined.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/sound.ts
- size: design
- cause: fire-and-forget scheduling of future hits
- confidence: sure

## Seeking away from a rising shell can leave its released whistle sounding
- where: apps/fireworks/src/launch.ts:49 (silence)
- scenario: With auto-launch off, launch one shell, wait until its whistle is audible, then seek to before the launch. The launcher detaches it before the next sound write. Tone's detach holds the gain at its current value, and returning the whistle only adds it to the free pool. The oscillator can keep sounding until another shell borrows it.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/sound.ts
- size: function
- cause: pooled oscillator returned with its gain held above zero
- confidence: sure

## The speed thumb cannot show rates the panel can set
- where: apps/fireworks/src/main.ts:96 (showRate)
- scenario: Pause the mix in the panel. The readout shows 0.00× while the range input clamps the assigned zero to its minimum of 0.1. A rate between the slider's 0.05 increments likewise displays a rounded position, even though the slider is supposed to reflect the current mix rate.
- evidence: read
- severity: low
- fix: apps/fireworks/index.html
- size: function
- cause: mix rate written into a clamped and stepped range input
- confidence: sure

## The speed control's ramp hold expires on a separate clock
- where: apps/fireworks/src/main.ts:93 (rate input handler)
- scenario: Move the speed slider, release it, and let the window go away before the 200 ms ramp plays out. On return the wall-clock deadline has passed even though the frame rebases and excluded the away interval from the ramp. The thumb snaps back to an intermediate rate while the ramp is still going.
- evidence: read
- severity: low
- size: function
- cause: wall-clock deadline for mix ramp state
- confidence: sure

## The controls are clipped on narrow viewports
- where: apps/fireworks/src/app.css:62 (.controls)
- scenario: Open the demo at a 240 CSS px viewport width, such as a zoomed browser window. The launch button, checkbox label, speed label and range, and readout all share one centered row with three 16 px gaps and no wrapping. The row overflows the viewport and the root hides the overflow, leaving controls clipped.
- evidence: read
- severity: medium
- size: line
- cause: nonwrapping controls inside a clipped viewport
- confidence: sure

## Auto-launch skips a beat when a frame crosses the end of its pass
- where: apps/fireworks/src/show.ts:96 (pace step)
- scenario: At 2×, a slow foreground frame advances the show from before a late beat in one 800 ms pass into the next pass. The patch steps once for the frame and tests only the new pass's beat. The previous pass never sends its launch, although auto-launch promises one shell per pass.
- evidence: read
- severity: medium
- size: function
- cause: pacer checks only the sampled pass
- confidence: sure

## Files read

apps/fireworks/src/app.css
apps/fireworks/src/frame.ts
apps/fireworks/src/launch.ts
apps/fireworks/src/main.ts
apps/fireworks/src/show.ts
apps/fireworks/src/sky.ts
apps/fireworks/src/sound.ts

<!-- done: 10 findings, files read: 7 -->
