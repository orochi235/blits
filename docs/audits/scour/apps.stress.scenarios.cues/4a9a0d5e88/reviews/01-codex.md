## The cue mix has no history for panel scrubbing
- where: apps/stress/src/scenarios/cues/scenario.ts:40 (cues)
- scenario: Play the cues demo and seek back in the debug panel → the mix was created without the history CLAUDE.md requires for panel seeking.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mix history omitted
- confidence: sure

## Cue runs retain a full fixture snapshot per frame
- where: apps/stress/src/scenarios/cues/scenario.ts:170 (step)
- scenario: Run a long CLI soak → each frame retains two floats per fixture until the run ends, even when output is aggregated or capped. At 48 fixtures, a million frames retain 768 MB of float data alone. The comparison can consume each frame as it arrives and retain only the first mismatch per value.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: deferred comparison requires full frame retention
- confidence: sure

## Fixture bars run backwards on narrow canvases
- where: apps/stress/src/scenarios/cues/view.ts:14 (draw)
- scenario: Select 96 fixtures on a 375 CSS pixel canvas → the fixed gaps consume 388 pixels and bar widths become negative, so rectangles draw leftwards. At 388 pixels they disappear entirely. The view should fit the gaps and fixture columns to the available width.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: fixed gaps exceed canvas width
- confidence: sure

## The reference cuts a BACK fade short at a canceled follow
- where: apps/stress/src/scenarios/cues/model.ts:107 (step)
- scenario: Press BACK on cue 2 just before its automatic follow to cue 3, with less than 1,500 ms to the follow → BACK cancels cue 3 and starts cue 2's 1,500 ms fade. Blits keeps that manual fade because its voice is already fading when the anchored out becomes due. The reference still drops cue 2 at its old anchored out time, and check reports a mismatch against a valid crossfade.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: scheduled out overrides an active manual fade in the reference
- confidence: sure

## BACK can erase follows from the scenario statistics
- where: apps/stress/src/scenarios/cues/scenario.ts:103 (go)
- scenario: Let an automatic follow start, then press BACK before the next GO → BACK replaces the chain and the only follow counter update, in GO, never sees that follow. A run ending before its next GO also undercounts.
- evidence: read
- severity: low
- fix:
- size: function
- cause: follow count deferred until GO
- confidence: sure

## A GO that interrupts a chain leaves the script's operator ahead of the desk
- where: apps/stress/src/scenarios/cues/script.ts:82 (press)
- scenario: Schedule a mid-fade GO that interrupts cue 1 before its follow to cue 2 → the script has already advanced its pointer to cue 2 and treats the new GO as starting cue 3 when choosing its next wait. The desk actually starts cue 2. A later BACK can even be emitted based on a positive script pointer while the desk is on cue 0 and ignores it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pointer advances through follows before their scheduled start
- confidence: sure

## The script retains every past fader operation throughout a soak
- where: apps/stress/src/scenarios/cues/script.ts:61 (show)
- scenario: Run a long cues soak → each slider move adds 10 to 99 frame entries, and the lookahead extends the map indefinitely without retiring past entries. Those allocations continue growing even with aggregated output and would persist if frame comparisons were streamed.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: replay and recent-action lookup depend on an unbounded operation cache
- confidence: sure

## The browser cue demo advances from a frame counter
- where: apps/stress/src/scenarios/cues/scenario.ts:166 (step)
- scenario: Watch the cues demo on a 120 Hz display → browser ticks feed successive frame indices and step turns them into 60 Hz timestamps, so a 1,500 ms BACK completes in about 750 ms of wall time. The browser demo needs to sync with the frame timestamp under CLAUDE.md. The CLI runner uses simulated frame times for reproducible checks.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: browser playback shares the CLI's fixed-rate simulation clock
- confidence: sure

## Files read

apps/stress/src/scenarios/cues/model.ts
apps/stress/src/scenarios/cues/scenario.ts
apps/stress/src/scenarios/cues/script.ts
apps/stress/src/scenarios/cues/view.ts

<!-- done: 8 findings, files read: 4 -->
