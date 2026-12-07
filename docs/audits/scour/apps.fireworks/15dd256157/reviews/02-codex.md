## The controls are clipped on narrow screens
- where: apps/fireworks/src/app.css:62 (.controls)
- scenario: Open the demo on a 320px-wide phone → the launch button, checkbox label, range control, readout, and three 16px gaps exceed the content width even with the label wrapping. The single centered flex row overflows and the root clips it instead of wrapping the controls into reachable rows.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: non-wrapping controls inside a clipped root
- confidence: sure

## The demo discards visible playback time when a frame stalls
- where: apps/fireworks/src/frame.ts:13 (createFrame)
- scenario: Leave the page visible and stall the main thread for 300ms → the next frame rebases the mix and skips the elapsed time just as if the tab had gone away. The show pauses during visible stalls instead of following its mix clock, and the gap heuristic also substitutes for the repository's focus-settling behavior.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/main.ts
- size: function
- cause: frame gap used as a visibility signal
- confidence: sure

## Fast playback ages sparks less than it advances the show
- where: apps/fireworks/src/frame.ts:18 (createFrame)
- scenario: Play at 2× with a 200ms frame gap → the mix and spark emission advance 400ms, but particle aging receives only 250ms. Existing sparks stay alive and fall too slowly relative to the shells that emitted them.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: wall-frame threshold applied to elapsed mix time
- confidence: sure

## Scrubbing leaves particles from the old timeline on screen
- where: apps/fireworks/src/sky.ts:102 (render)
- scenario: Pause just after a visible burst, then seek back to before its shell launched → the same already-emitted particles remain over the earlier scene, frozen while paused. Seeking into a bloom from a later point likewise cannot reconstruct its earlier particles simply by updating the existing system with zero seconds. The panel seek is supposed to move the full visible demo.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/main.ts, apps/fireworks/src/frame.ts
- size: design
- cause: particle motion state lives outside the mix history
- confidence: sure

## The launch pacer skips beats on a slow frame
- where: apps/fireworks/src/show.ts:98 (pace)
- scenario: At 2× speed, a frame gap under 250ms can cross the beat late in one 800ms pass and land at the beginning of the next pass → the patch tests only the new pass and never sends the preceding pass's beat. One launch is lost even though the mix played through its beat.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame-sampled threshold checks only the current pass
- confidence: sure

## Blooming shells keep all six rise whistles busy
- where: apps/fireworks/src/launch.ts:91 (createLauncher)
- scenario: Click Launch six times, wait about 1.3 mix seconds, then click again → the six rises are over, but the bloom handles still own all six oscillators until about 2 seconds. The seventh shell rises silently despite all six whistles being idle. Seeking into bloom-only history can likewise reserve a whistle for a shell with no rise remaining.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/show.ts
- size: function
- cause: pool allocation tracks bloom lifetime instead of rise lifetime
- confidence: sure

## Already booked bangs still play after a pause or seek
- where: apps/fireworks/src/main.ts:57 (Tone driver take callback)
- scenario: Pause or seek back just before a bang that the audio driver has booked within its 150ms lookahead → the mix removes the booking, but the Tone instruments still fire at the old time. A rate ramp can also rebook a moved hit while the original remains queued. The audio must follow the mix's playback controls.
- evidence: read
- severity: medium
- fix: apps/fireworks/src/sound.ts
- size: design
- cause: scheduled playback supplies no cancellation handle
- confidence: sure

## The speed control drops changes made before starting the show
- where: apps/fireworks/src/main.ts:92 (start click handler)
- scenario: Set the enabled speed slider to 0.5× before clicking Start the show → no listener has been installed yet, so the mix starts at 1× and the first frame moves the slider back. The selected starting speed should be applied or the control should be disabled until it can act.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: initial range value is ignored
- confidence: sure

## The slider cannot display rates outside its fixed range
- where: apps/fireworks/src/main.ts:99 (showRate)
- scenario: Set the mix's own rate to zero through its public rate control → the readout says 0.00×, but assigning zero to the range clamps the thumb to its 0.1 minimum. A negative mix rate produces the same minimum thumb position. The slider is documented to follow the mix rate.
- evidence: read
- severity: low
- fix: apps/fireworks/index.html
- size: function
- cause: range constraints exclude rates the mix can report
- confidence: sure

## Overlapping bangs can overload the audio output
- where: apps/fireworks/src/sound.ts:81 (createSounds)
- scenario: Rapidly click the same side of the sky several times → each shell gets a separate burst instrument, and their nearly simultaneous full-volume C1 thumps and noise tails sum into a fixed 0.8 gain with no output limiter. Several aligned hits can exceed full scale and clip even when a single bang fits.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unrestricted burst summing with fixed master gain
- confidence: likely

## Files read

apps/fireworks/src/app.css
apps/fireworks/src/frame.ts
apps/fireworks/src/launch.ts
apps/fireworks/src/main.ts
apps/fireworks/src/show.ts
apps/fireworks/src/sky.ts
apps/fireworks/src/sound.ts

<!-- done: 10 findings, files read: 7 -->
