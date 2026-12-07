## Mid-chain interruptions leave the script's desk pointer ahead of the cue actually playing
- where: apps/stress/src/scenarios/cues/script.ts:82 (press)
- scenario: GO starts a cue with a short fade followed by a long delay, and the generator picks a second button press during the first fade. The generator has already advanced its pointer to the follow cue, while the desk still treats the first cue as current. The next GO is timed for the wrong cue's chain, and a later BACK can be generated on the assumption that a previous cue exists when the desk is still at cue zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pointer advanced through follows before they start
- confidence: sure

## The cue strip draws overlapping fixtures when the gaps consume the canvas
- where: apps/stress/src/scenarios/cues/view.ts:14 (draw)
- scenario: The default 48 fixtures at a canvas width of 180 CSS pixels produce a negative bar width. Canvas draws those rectangles leftward and clips or overlaps the fixture display. The strip should fit the available width with nonnegative bar widths.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fixed gaps exceed available width
- confidence: sure

## The operator script retains every past fader sample
- where: apps/stress/src/scenarios/cues/script.ts:61 (show)
- scenario: During a long stress run, every fader movement adds 10–99 separate entries. Once those frames have played, the same map still retains all those entries alongside future actions, so the script's memory grows throughout the run even when the cue stack is steady.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/cues/scenario.ts
- size: design
- cause: generated schedule has no retention bound
- confidence: sure

## The stress viewer records every fixture on every frame without consuming the recording
- where: apps/stress/src/scenarios/cues/scenario.ts:168 (step)
- scenario: Open the interactive cues scenario and let it play for one run. Each animation frame allocates and retains a copy of both fixture columns, but the viewer only draws the live columns and never calls check(). Long or large runs grow the recording for their entire lifetime.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unconditional recording of check data
- confidence: sure

## The interactive cue desk runs at the display's refresh rate
- where: apps/stress/src/scenarios/cues/scenario.ts:166 (step)
- scenario: The browser calls step once per requestAnimationFrame. On a 120 Hz display the mix advances about two simulated seconds per real second because the scenario supplies frame index times a fixed 60 Hz interval. The on-screen mix should sync to the frame's real timestamp, while the stress runner can continue to feed deterministic timestamps.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: simulation clock shared with interactive playback
- confidence: sure

## The cue mix has no history for the debug panel to scrub
- where: apps/stress/src/scenarios/cues/scenario.ts:40 (cues)
- scenario: Run the interactive cue desk through several GOs and attempt to seek to the stage before one of them. The mix has no history or tape to restore the prior voices and input changes, although CLAUDE.md requires history for demos so the panel can seek.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing mix history
- confidence: sure

## BACK cuts the reference model's crossfade short at a canceled follow
- where: apps/stress/src/scenarios/cues/model.ts:107 (step)
- scenario: Press BACK from a nonzero cue with a follow due in 500 ms. BACK removes the waiting follow and starts a 1500 ms fade on the outgoing cue, but the model still discards the cue at its old follow deadline. Blits continues the explicit fade because the anchored out only starts on live or frozen voices. The checker reports false level or hue differences for the remainder of the crossfade.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stale follow cutoff overrides explicit fade
- confidence: sure

## The follow counter loses cues when BACK replaces their chain
- where: apps/stress/src/scenarios/cues/scenario.ts:156 (back)
- scenario: Let a follow start and then press BACK before the next GO. BACK replaces the chain, while only GO counts the started follows. The follow never appears in the reported statistics. A follow at the end of a run is likewise missing if no subsequent GO flushes the count.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: follow accounting deferred until GO
- confidence: sure

## A second BACK lets the outgoing cue keep fading in in the reference model
- where: apps/stress/src/scenarios/cues/model.ts:115 (step)
- scenario: Replay a Show with two BACK presses 500 ms apart from cue index two or higher. At 1000 ms after the first BACK, the intermediate cue has about 4/9 weight in the model. Blits holds its fade-in at the second press's 1/3 weight before applying the fade-out, giving about 2/9. The built-in generator spaces BACK presses farther apart, but the model accepts a Show with interrupted crossfades.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fade-in sampled after fade-out begins
- confidence: sure

## Files read

apps/stress/src/scenarios/cues/model.ts
apps/stress/src/scenarios/cues/scenario.ts
apps/stress/src/scenarios/cues/script.ts
apps/stress/src/scenarios/cues/view.ts

<!-- done: 9 findings, files read: 4 -->
