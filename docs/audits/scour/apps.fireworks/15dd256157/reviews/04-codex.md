## A narrow viewport clips the speed controls
- where: apps/fireworks/src/app.css:62 (.controls)
- scenario: Open the show on a 320px phone → the three gaps, launch button, checkbox label, speed label and range input, and readout compete for a single row wider than the available space. The centered row overflows and the root hides the overflow, so controls can be cut off. They should wrap or fit the viewport.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: nonwrapping controls inside a clipped root
- confidence: likely

## Rate slider uses a separate wall-clock deadline to decide when to follow the mix
- where: apps/fireworks/src/main.ts:92 (rate input listener)
- scenario: Change speed and immediately pause or seek in the debugger → the readout reflects the mix's new rate but the thumb continues to show the old requested setting until an independent wall-clock deadline expires. The slider should follow mix state and the demo should use the mix as its clock per CLAUDE.md.
- evidence: read
- severity: low
- fix:
- size: function
- cause: wall-clock ramp tracking
- confidence: sure

## The show keeps advancing when an unfocused tab still gets animation frames
- where: apps/fireworks/src/frame.ts:13 (createFrame)
- scenario: Switch focus to another window while leaving the show visible → regular frames continue syncing and launching shells indefinitely. No focus handler or shared loop settles the voices and stops the demo as required by CLAUDE.md.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/main.ts
- size: design
- cause: elapsed frame gap used as a focus proxy
- confidence: sure

## Particle motion and fades live outside the mix and cannot be scrubbed
- where: apps/fireworks/src/sky.ts:102 (createSky)
- scenario: Seek back from a visible bloom to before the shell launched → the already-emitted particles are still at their old positions and ages. Forward sync resumes the same simulation and may emit a second bloom. Quarks integrates the particles and their life fades in the frame loop, so the panel cannot restore that motion through the mix as required by CLAUDE.md.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/frame.ts, apps/fireworks/src/main.ts, apps/fireworks/src/show.ts
- size: design
- cause: mutable particle simulation driven by forward frame deltas
- confidence: sure

## Active particles age less than the elapsed mix time after a slow frame
- where: apps/fireworks/src/frame.ts:18 (createFrame)
- scenario: Run at 2× and spend 200 ms between frames → the mix advances roughly 400 ms and the sparks driver sees that full time, but sky.render receives only 250 ms of aging. The particles visibly lag the mix.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: a host-gap threshold also caps mix time
- confidence: sure

## A booked bang survives a panel pause or seek that invalidates it
- where: apps/fireworks/src/main.ts:52 (sound take callback)
- scenario: Pause or seek just before a bang that the Tone driver already booked in its 150 ms lookahead → the synth is already scheduled and still fires at its old time. The driver needs a cancellation handle to retract the scheduled hit and book it again when appropriate.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/sound.ts
- size: design
- cause: scheduled synth events have no cancellation handle
- confidence: sure

## The speed slider discards changes made before the show starts
- where: apps/fireworks/src/main.ts:92 (rate input listener)
- scenario: Set the enabled speed slider to 0.5× before clicking Start the show → no listener takes that input. The mix starts at 1× and the first frame resets the slider to 1×. The speed selected before starting should take effect.
- evidence: read
- severity: low
- fix:
- size: function
- cause: listener added after the initially enabled control can be used
- confidence: sure

## A slow frame can skip an entire automatic launch beat
- where: apps/fireworks/src/show.ts:97 (pace step)
- scenario: At 2×, a frame gap under 250 ms can go from before a late beat in one 800 ms pass to the next pass. The patch checks only the pass at the new sample and never sends the beat it crossed, yielding fewer launches than the promised one per pass.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoint-only sampling of a beat crossing
- confidence: sure

## Whistles stay reserved throughout the silent bloom
- where: apps/fireworks/src/launch.ts:91 (tend)
- scenario: Launch six shells together, then launch another 1.2 mix seconds later → all six rises are over and the whistles are silent, but their pending release is tied to the end of the 900 ms bloom. The seventh shell gets no whistle even though no earlier shell is rising. A seek directly into a bloom can likewise borrow a whistle unnecessarily.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/show.ts
- size: function
- cause: whistle lifetime tied to bloom completion
- confidence: sure

## Returning a whistle to the pool can leave it audibly sounding
- where: apps/fireworks/src/launch.ts:49 (silence)
- scenario: Seek back before the launch of a shell midway through its whistle → the former bloom handle becomes done, and tend detaches its sound and returns the oscillator. Tone's driver holds detached targets at their current values, so a positive gain stays audible indefinitely until that oscillator is used again.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/sound.ts
- size: function
- cause: pooled oscillator gain is held instead of cleared on release
- confidence: sure

## An old launch timestamp delays a replacement beat after the tape branches
- where: apps/fireworks/src/launch.ts:77 (pace)
- scenario: A slow frame originally detects a beat late. Seek back before that beat, launch manually to cut off the old tape, then recross the beat on smoother frames → the new beat is put in owed but the obsolete flight's later timestamp blocks the replacement. The replacement should launch when the new branch crosses the beat.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: host beat bookkeeping treats a discarded cue as awaiting replay
- confidence: likely

## Expiring a flight during replay can cut off future cues
- where: apps/fireworks/src/launch.ts:100 (tend)
- scenario: Seek into recent history and replay across a frame where a flight first exceeds the retention threshold. If replay sampling reaches that threshold before the original recorded drop, tend makes a new host drop call while future tape entries still exist. That call branches the tape and discards later launches instead of merely cleaning up the driver attachment.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: frame-dependent housekeeping records a branching host operation
- confidence: likely

## The burst pool keeps peak-sized audio graphs for the entire show
- where: apps/fireworks/src/sound.ts:89 (burstFor)
- scenario: Pause the mix, queue many launches, and resume so their bangs overlap → each simultaneous shell needs another burst graph. Every graph remains connected and retained in bursts, along with its most recent shell, even after the show returns to one launch at a time. Larger volleys can keep raising the permanent resource cost.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: unbounded pool with no disposal or idle eviction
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
