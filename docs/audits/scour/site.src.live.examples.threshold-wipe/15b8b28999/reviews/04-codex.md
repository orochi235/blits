## Future clicks can block new bursts after a rewind
- where: site/src/live/examples/burst.ts:93 (canvas click handler)
- scenario: Fill the 32-click quota, then seek to before those clicks in the debug panel and click the canvas. The retained future bursts still fill the quota, so the click returns before it can cue a burst and branch the tape. The new branch should be able to create bursts without being charged for the discarded future.
- evidence: read
- severity: medium
- size: function
- cause: click quota counts entries from ahead of the playhead
- confidence: sure

## Seeking back across a mode switch breaks WebGPU rendering
- where: site/src/live/examples/threshold-wipe.ts:255 (choose)
- scenario: On WebGPU, switch from hardMix to linearLight and seek back to the hardMix sweep in the debug panel. The transport restores the old mix, but choose previously closed it. The GPU engine removes the mix's side on close, so restore calls regrid, gpuOf throws, and the previous grid has already been destroyed. The restored sweep should render in the old mode.
- evidence: read
- severity: high
- size: design
- cause: a mix is closed while seek history still needs its GPU side
- confidence: sure

## A restored CPU mode is absent from the debug panel
- where: site/src/live/examples/threshold-wipe.ts:219 (restore)
- scenario: Run with the CPU engine, change to linearLight, and seek back to hardMix. The canvas and selected mode return to hardMix, but close removed the hardMix mix from the watches registry. The listed linearLight mix has its sweep parked at that point. The panel should show the sweep that drives the restored canvas.
- evidence: read
- severity: medium
- size: design
- cause: transport membership and debug registration have different lifetimes
- confidence: sure

## Changing mode during a debugger rewind leaves incompatible replay calls
- where: site/src/live/examples/threshold-wipe.ts:250 (choose)
- scenario: On CPU, select linearLight, use a debugger hold to seek back to hardMix, and select vividLight before releasing the hold. The hold preserves the tape's future while choose discards the linearLight pick and drops hardMix again. Free the hold and advance through the original switch. Its recorded drop still targets hardMix, which is already absent, so replay throws instead of continuing the selected sweep.
- evidence: read
- severity: medium
- size: design
- cause: local branch cleanup assumes the debugger hold truncated the tape
- confidence: sure

## Map and mode changes do not redraw a paused stage
- where: site/src/live/examples/threshold-wipe.ts:261 (onMode and onMap)
- scenario: Click the stage's outer Pause button and select clouds or linearLight. The pressed control changes, but the stage has stopped requesting frames. On CPU the old image stays in place, and on WebGPU regrid reconfigures the canvas without submitting a new frame. The selected map or mode should display at the paused sweep position.
- evidence: read
- severity: medium
- size: function
- cause: option handlers invalidate only the suspended frame loop
- confidence: sure

## The sweep slider cannot update the picture while the stage is paused
- where: site/src/live/examples/threshold-wipe.ts:235 (start)
- scenario: Pause the outer demo stage and drag the enabled sweep slider. The handle seeks, but the frame loop is suspended and show.onSeek only listens to transport seeks. The slider moves over a frozen picture until the outer stage resumes. It should show the selected sweep position as it is dragged.
- evidence: read
- severity: medium
- fix: site/src/live/play.ts
- size: function
- cause: voice scrubs have no immediate redraw
- confidence: sure

## A failed WebGPU canvas setup leaves the demo partially mounted
- where: site/src/live/examples/threshold-wipe.ts:167 (GPU device continuation)
- scenario: A browser grants a WebGPU device but cannot create a WebGPU context for this canvas. start enables the controls and creates a named mix before gpuGrid calls configure on the null context. The rejection escapes demo's synchronous error handler and the cleanup callback has yet to be registered, leaving the controls and mix active around a blank canvas. Startup should fall back or report the failure and clean up.
- evidence: read
- severity: medium
- size: function
- cause: async initialization is outside the setup error handler and registers cleanup late
- confidence: sure

## Rapidly re-enabling Disabled stalls the saturation transition
- where: site/src/live/examples/retheme.ts:174 (Disabled button handler)
- scenario: Let Disabled finish, turn it off, then turn it on 100 ms into the fade-out. The old fully established mute keeps fading down at the same rate the new mute fades up. Their combined opacity stays near 80% for the old fade's remaining 400 ms, so the card stays partly colored despite the new press. It should start moving back toward gray from the current opacity.
- evidence: read
- severity: low
- size: function
- cause: reversal starts a new fade instead of redirecting the existing contribution
- confidence: sure

## Mode history grows without a bound while the sweep is paused
- where: site/src/live/examples/threshold-wipe.ts:309 (frame callback)
- scenario: Pause the sweep with its own Play/Pause button and alternate linearLight and hardMix without resuming. Every click adds a new mix and sweep to picks at the same mix time. The 12-second horizon never advances, so this list and the transport's retained mode history keep growing for as long as the sweep stays paused.
- evidence: read
- severity: low
- size: design
- cause: retention by elapsed mix time alone cannot evict mode switches made at rate zero
- confidence: sure

## Narrow stages can break reveal text inside a word
- where: site/src/live/examples/reveal.ts:39 (demo setup)
- scenario: Open the examples in a narrow viewport or zoom in until the sentence must wrap. Every character is its own inline-block, so the browser can wrap after a letter inside Concurrent or effects instead of wrapping between the words. Letters should retain their stagger while wrapping as readable words.
- evidence: read
- severity: low
- fix: site/src/styles/examples.css
- size: function
- cause: per-letter layout boxes have no nonbreaking word grouping
- confidence: sure

## A queued sequence restart overrides a later debugger seek
- where: site/src/live/examples/sequence.ts:117 (frame callback)
- scenario: Hold the sequence in the debugger, advance just past the 3,200 ms endpoint, and let one animation frame run so it requests the rewind. Before releasing the hold, seek back to 1,200 ms. The callback clears asked but the hold still has the first rewind queued. Releasing the hold seeks to the opening and discards the debugger's later position. Playback should resume from 1,200 ms.
- evidence: read
- severity: medium
- size: function
- cause: the automatic rewind is queued during a debugger hold and cannot be withdrawn by clearing asked
- confidence: sure

## Files read

site/src/live/examples/burst.ts
site/src/live/examples/crossfade.ts
site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts
site/src/live/examples/sequence.ts
site/src/live/examples/threshold-wipe.ts

<!-- done: 11 findings, files read: 8 -->
