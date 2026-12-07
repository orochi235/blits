## A stalled frame discards elapsed show time from the mix
- where: apps/fireworks/src/frame.ts:13 (createFrame)
- scenario: A foreground frame takes more than 250 ms, for example while the browser is busy, then the next callback rebases the mix and skips the gap as if the tab had been hidden. The demo should sync its clock to the frame timestamp and handle focus changes through the shared demo loop.
- evidence: read
- severity: medium
- size: function
- cause: a separate frame timestamp and a gap heuristic substitute for the demo loop
- confidence: sure

## The show runs without settling on focus loss
- where: apps/fireworks/src/main.ts:115 (frame)
- scenario: Move focus from the fireworks to another window while a shell is rising. The recursive animation loop does not fade voices to rest and restore them on focus as required for demos.
- evidence: read
- severity: medium
- size: function
- cause: bare requestAnimationFrame loop omits focus handling
- confidence: sure

## Live particles stay on screen when the panel seeks to an earlier scene
- where: apps/fireworks/src/sky.ts:101 (createSky.render)
- scenario: Seek back to before a shell was launched while its bloom is visible. The mix restores the earlier voices, but the shared particle system still draws the later bloom and merely continues aging it on subsequent frames. The panel seek should restore the earlier visible scene.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/main.ts, apps/fireworks/src/frame.ts
- size: design
- cause: particle motion and lifetime are integrated in the frame loop outside mix history
- confidence: sure

## Sparks fall behind the mix at fast rates during dropped frames
- where: apps/fireworks/src/frame.ts:18 (createFrame)
- scenario: Run at 2× and encounter a 200 ms frame gap. The mix advances 400 ms of show time but the renderer gets at most 250 ms, leaving existing particles younger than their cue time warrants.
- evidence: read
- severity: medium
- size: line
- cause: a host-frame threshold also caps elapsed mix time
- confidence: sure

## Booked bangs and crackles survive a pause, seek, or retime
- where: apps/fireworks/src/main.ts:52 (driveSound take callback)
- scenario: Pause or seek in the panel just after a bang enters the audio driver's 150 ms lookahead window. The booker retracts the scheduled hit, but the synth still plays it at the old time because the callback returns no cancellation handle. Retiming can book a second copy.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/sound.ts
- size: design
- cause: irreversible audio scheduling through a cancellable booking interface
- confidence: sure

## A slow frame can skip an automatic launch
- where: apps/fireworks/src/show.ts:100 (pace step)
- scenario: At 2×, a dropped frame can move from just before a late beat in one 800 ms pass to the next pass. The step callback checks only the destination pass, so it never sends the crossed beat even though each pass is meant to launch once.
- evidence: read
- severity: medium
- size: function
- cause: endpoint sampling of a repeating event
- confidence: sure

## Blooming shells hold whistles after the rise is over
- where: apps/fireworks/src/launch.ts:91 (createLauncher.tend)
- scenario: Click six times quickly, wait for the six rises to turn into blooms, then launch another shell. All six whistles remain checked out for the 900 ms blooms, which have no whistle pose, so the new rise is silent. Seeking directly into old blooms also checks out whistles that no longer have a rise to drive.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/show.ts
- size: function
- cause: whistle ownership follows the bloom handle instead of the rise
- confidence: sure

## The speed thumb can disagree with the live rate
- where: apps/fireworks/src/main.ts:99 (showRate)
- scenario: Use the debugger to set the mix rate between slider steps, or seek back to such a rate. The output shows the mix rate but the native slider rounds its assigned value to the input's 0.05 step, leaving its thumb at a different rate.
- evidence: read
- severity: low
- fix: apps/fireworks/index.html
- size: function
- cause: native range sanitization clips the observed rate
- confidence: sure

## Narrow windows clip the speed controls
- where: apps/fireworks/src/app.css:62 (.controls)
- scenario: Open the show in a sufficiently narrow split-screen or mobile viewport. The controls stay in a single centered flex row with fixed gaps, a native range input, and a minimum readout width, so the outer controls extend past the viewport and the page's hidden overflow makes them unreachable.
- evidence: read
- severity: medium
- size: function
- cause: single-row controls in a non-scrolling viewport
- confidence: sure

## Peak audio concurrency permanently grows the instrument pool
- where: apps/fireworks/src/sound.ts:89 (burstFor)
- scenario: Launch repeated batches of increasingly many simultaneous shells. Each peak adds connected synths, filters, and panners, and they remain connected and retain their last shell after the batch ends. The pool has neither an upper bound nor idle eviction.
- evidence: read
- severity: low
- size: design
- cause: permanent high-water allocation of burst instruments
- confidence: sure

## Branching before a shell was launched strands its flight and whistle
- where: apps/fireworks/src/launch.ts:91 (createLauncher.tend)
- scenario: Launch a shell, seek back to before the launch, then launch a different shell to replace the recorded future. The seek parks the old bloom handle in pending state and removes it from the mix's active voices. With its cue cut from the tape, it never becomes done, so every tend clears its expiration and keeps or reborrows its whistle. Repeating this can exhaust the whistles and retain spark bindings indefinitely.
- evidence: read
- severity: medium
- size: design
- cause: a pending handle is treated as present even when its cue is absent from the current branch
- confidence: sure

## Stepping the paused mix leaves existing particles frozen
- where: apps/fireworks/src/frame.ts:15 (createFrame)
- scenario: Pause in the panel during a bloom, then use the panel's single-step control. The panel advances the mix before the next animation callback. The callback samples its before time after that advance and sees no further movement, so visible particles do not move or age with the step.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/main.ts, apps/fireworks/src/sky.ts
- size: design
- cause: particle time only counts progress inside the app's own sync
- confidence: sure

## The slider's ramp grace period runs on a different clock from the ramp
- where: apps/fireworks/src/main.ts:93 (rate input handler)
- scenario: Change the speed immediately before switching tabs. The wall-clock grace period expires while the show's clock and its pending ramp are held. On return, the thumb jumps back to the old live rate and then follows the still-pending ramp, contrary to the control's stated behavior during a user ramp.
- evidence: read
- severity: low
- size: function
- cause: the UI tracks ramp completion with its own wall-clock deadline
- confidence: sure

## Files read

apps/fireworks/src/app.css
apps/fireworks/src/frame.ts
apps/fireworks/src/launch.ts
apps/fireworks/src/main.ts
apps/fireworks/src/show.ts
apps/fireworks/src/sky.ts
apps/fireworks/src/sound.ts

<!-- done: 13 findings, files read: 7 -->
