## The explainer keeps its own clock and replay direction
- where: site/src/explainers/kit/player.ts:64 (Player.step)
- scenario: Ordinary playback and boomerang advance a host-owned frame index and synthetic wall timestamp. The UI computes direction from its own time and requests seeks for each reverse frame. The explainer rules require playback time and rate to come from blits.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/Explainer.tsx
- size: design
- cause: playback driven by a second clock
- confidence: sure

## Player creates unnamed mixes
- where: site/src/explainers/kit/player.ts:105 (Player.constructor)
- scenario: Open the Mix explainer with the panel. The player creates a single-voice mix for each ledger row without a name and immediately unregisters it. These mixes are missing from the panel despite the repository rule to name every mix.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: solo mix factory calls omit the name
- confidence: sure

## The trace retains every recorded sample past its stated limit
- where: site/src/explainers/kit/player.ts:351 (Player.keep)
- scenario: Play a recording scene beyond ten seconds. The returned frame shows the last 600 samples, but the player still holds every earlier sample. Continued forward playback grows the retained history without a bound, contrary to the scene contract.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/scene.ts
- size: design
- cause: history cap applies only to the returned array
- confidence: sure

## Scrubbing into an initially hidden interval leaves the player at the later frame
- where: site/src/explainers/kit/player.ts:291 (Player.back)
- scenario: Set Hide the tab at to 0 ms in the Time explainer, play past the hidden interval, then scrub to zero. No frame in the requested interval ever synced, so back returns with the later frame, its visible flag, and its poses still selected. The UI follows that later time.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: rewind requires an earlier synced frame
- confidence: sure

## Debugger jumps can skip pending scene events permanently
- where: site/src/explainers/kit/player.ts:277 (Player.follow)
- scenario: Set a future Cut line 2 time in Score, then use the debugger to seek beyond it before the player has reached it. Follow moves the frame index straight past the cut. The next step only looks for events inside that next frame's window, and raises reached past the cut, so line 2 never gets its fade on that pass.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: following an external jump bypasses unrecorded events
- confidence: sure

## External seeks can leave the trace behind the displayed pose
- where: site/src/explainers/kit/player.ts:283 (Player.follow)
- scenario: Use the debugger to seek forward beyond the samples collected so far in Signal. The player probes at the new time but keeps only the old history. Signal draws its three readouts from the last trace sample, so they report the pre-seek values even though the timeline has moved.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: follow updates poses without recording the destination
- confidence: sure

## Debugger movement leaves the frame's hidden flag at its old value
- where: site/src/explainers/kit/player.ts:279 (Player.follow)
- scenario: Pause the Time explainer in its simulated hidden interval, then seek the mix in the debugger to an earlier visible frame. Follow reads poses for the visible destination but returns hidden true from the originating frame, so the canvas still shows the tab as hidden.
- evidence: read
- severity: low
- fix:
- size: function
- cause: follow omits destination visibility
- confidence: sure

## A frame-aligned event can fire twice
- where: site/src/explainers/kit/player.ts:209 (Player.step)
- scenario: Declare a cue at 2 * FRAME. It runs at frame 2, and at frame 3 it passes the lower bound again because 3 * FRAME - FRAME rounds below 2 * FRAME. A cue callback creates a second voice even though SceneEvent promises one call.
- evidence: read
- severity: low
- fix:
- size: line
- cause: adjacent event windows use differently rounded boundaries
- confidence: sure

## The end mark is late for a scene that rebases
- where: site/src/explainers/kit/player.ts:236 (Player.step)
- scenario: In the Time explainer's with-rebase lane, the default hidden interval makes the mix clock omit roughly 2.5 seconds. The end mark was announced on the first frame using the full eight-second run, so when the timeline reaches its end the mix's end mark is still roughly 2.5 seconds away.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: end timestamp assumes the mix clock takes every host interval
- confidence: sure

## A returned frame's pose changes when the next frame is played
- where: site/src/explainers/kit/player.ts:192 (Player.frame)
- scenario: Keep the frame returned by at(0), then play at(1000) in a scene with a moving voice. The first frame retains t = 0 but its poses and solo poses are overwritten with later results through the shared arrays.
- evidence: read
- severity: low
- fix:
- size: function
- cause: returned frame aliases mutable pose arrays
- confidence: sure

## The mix flashes into the debug registry during an unlisted run
- where: site/src/explainers/kit/player.ts:123 (Player.constructor)
- scenario: Change controls while watching the registry. The track sampler uses listed false, but its main mix is created before being closed, so a registry subscriber receives add and gone events for a mix promised to be off the list from the start.
- evidence: read
- severity: low
- fix:
- size: function
- cause: debugger registration is undone after construction
- confidence: likely

## Settling leaves the solo lamps lit
- where: site/src/explainers/kit/settle.ts:86 (settled)
- scenario: Blur the window while the Channels explainer is playing with both voice lamps lit. The folded output fades, but the A and B lamps still draw the original values from frame.alone after the 400 ms settle.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: settle weights only the folded poses
- confidence: sure

## Signal's lamps never settle on window blur
- where: site/src/explainers/kit/settle.ts:93 (settled)
- scenario: Blur the window while the Signal explainer is playing. Its current lamps read the last history sample, which is passed through unchanged, so the lights stay where they stopped instead of fading to rest.
- evidence: read
- severity: medium
- fix: site/src/explainers/Signal.tsx
- size: function
- cause: current output is drawn from the historical trace
- confidence: sure

## Settling ignores the weight threshold of a last channel
- where: site/src/explainers/kit/settle.ts:90 (settled)
- scenario: Select last in the Channels explainer and blur the window with a lit folded lamp. The last channel has no scale function and drops its contribution below the mix's weight threshold. Settle keeps the value even at zero, leaving the lamp lit.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: manual pose weighting bypasses the channel fold
- confidence: sure

## Replaying across the hidden interval loses the rebase
- where: site/src/explainers/kit/player.ts:207 (Player.step)
- scenario: Play the Time explainer past the default hidden interval, scrub back before it, then play across it again. The with-rebase lane skips the rebase callback because reached is still ahead of it. Rebase sets a flag for the next sync and is never recorded as a replayable call, so the returning sync counts the hidden wall-time gap and the lane can jump ahead.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: replay assumes all scene callbacks are recorded on the tape
- confidence: sure

## A scene with a shared transport throws on its first frame
- where: site/src/explainers/kit/player.ts:232 (Player.step)
- scenario: Return a transport from Scene.options, which accepts MixOptions, then request at(0) for a scene that syncs. The player passes the transport to mix but calls mix.sync, which explicitly throws for a shared transport. The transport owns sync and seek in this configuration.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/scene.ts
- size: design
- cause: forwarded transport option conflicts with mix-level clock calls
- confidence: sure

## Seeking before a subject's first probe preserves a future pose
- where: site/src/explainers/kit/player.ts:334 (Player.read)
- scenario: Define a subject that probing skips until 500 ms, play past its first visible pose, then seek back to 100 ms. The search finds no previous probe and leaves the subject's existing later pose in the array. A fresh run at 100 ms has an empty pose for the same subject.
- evidence: read
- severity: low
- fix:
- size: line
- cause: rewind lacks a default pose when no earlier observation exists
- confidence: sure

## Files read

site/src/explainers/kit/Ledger.tsx
site/src/explainers/kit/player.ts
site/src/explainers/kit/scene.ts
site/src/explainers/kit/settle-ms.ts
site/src/explainers/kit/settle.ts

<!-- done: 17 findings, files read: 5 -->
