## Boomerang playback keeps a second clock on the return leg
- where: site/src/explainers/kit/playhead.ts:83 (Playhead.sync)
- scenario: Set the mix's rate to 2 as in the playhead clock test, then let a default boomerang reach its turn. The outbound leg honors that rate. The return leg subtracts browser timestamps and seeks without syncing, so the return proceeds at one millisecond per millisecond regardless of the mix rate. CLAUDE.md requires the mix clock to drive playback and speed on every frame.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: separate reverse clock
- confidence: sure

## Resuming after a scrub into a hidden interval loses the scrubbed time
- where: site/src/explainers/kit/player.ts:270 (Player.sync)
- scenario: In the Time explainer, pause before the default 2000–4500 ms hidden interval, scrub to 3500 ms, and press Play. The last browser frame was a visible one, so subtracting the mix's last timestamp from that browser timestamp does not account for the scrubbed portion of the hidden interval. The playhead initially stays near 3500 ms while the clock counts up from the last visible sample near 2000 ms. It should have about one second left until the scene becomes visible again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hidden resume inherits the pre-scrub browser timestamp
- confidence: sure

## Backward scrubs treat skipped visible samples as hidden frames
- where: site/src/explainers/kit/player.ts:581 (Player.back)
- scenario: Run the Voice explainer on a browser producing frames around 30 Hz, then scrub backward into a 60 Hz sample slot the live run skipped. The player seeks to the prior retained sample, sets the frame and slider to the requested time, and displays the prior pose. Player.seek then skips its numeric seek because the target slot has no saved clock entry. The mix and pose should be read at the requested visible time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: missing sample is treated as an intentionally hidden sample
- confidence: sure

## Replay events disappear when a browser frame skips their sample
- where: site/src/explainers/kit/player.ts:474 (Player.due)
- scenario: In the Time explainer's Loop mode, let the twin run through its default 4500 ms rebase once. On a later lap let the browser jump from 4490 to 4525 ms, as it can at 30 Hz. The replay scan starts just after 4500 ms, excludes the rebase at 4500, and the supposedly rebased twin advances across the hidden gap. The rebase should run on the first visible sync after crossing 4500 ms on each lap.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay bounds use the preceding nominal slot instead of the previous accepted frame
- confidence: sure

## Seeking backward can put the current host input into a historical Signal sample
- where: site/src/explainers/kit/player.ts:239 (Player.seek)
- scenario: Let the default steps Signal demo play past 2000 ms, then scrub to 505 ms. The seek restores the old mix state, but recording the fractionally sought frame replaces the original 0.1 input with the current 0.9 held in the scene's record callback. The Level lamp and trace then disagree with the historical input that drove the restored gate and slew. A debugger seek can do the same when follow drops and records the historical entry again.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/scene.ts, site/src/explainers/signal/scene.ts
- size: design
- cause: historical recording reads present host state
- confidence: sure

## Starting Loop at a fractional endpoint wraps before any time passes
- where: site/src/explainers/kit/playhead.ts:101 (Playhead.sync)
- scenario: Use the Score explainer at a tempo that puts its duration between 60 Hz sample boundaries. Scrub to the right edge and press Play in Loop mode. The end scrub rounds up for the mix while the slider stays at the exact duration. The first rebased sync reads that rounded-up time and immediately wraps despite zero elapsed playback time. The first sync should hold the endpoint, as it does for a frame-aligned run.
- evidence: read
- severity: low
- fix:
- size: function
- cause: rounded endpoint compared against the exact duration
- confidence: sure

## A long browser frame can make repeat playback lose the start permanently
- where: site/src/explainers/kit/playhead.ts:94 (Playhead.sync)
- scenario: Leave a focused explainer running in Loop mode and suspend the browser's main thread long enough that one RAF interval exceeds the run duration plus its one-second history margin. The player syncs the entire interval before checking the wrap, so the mix has already evicted the start. The wrap seeks to the earliest retained frame, which can already lie past the end, and further wraps cannot recover the start. Loop mode should keep the run available while advancing over the missed time.
- evidence: read
- severity: medium
- fix: site/src/explainers/kit/player.ts
- size: design
- cause: end check runs after the sync can evict the wrap target
- confidence: sure

## Offline timeline sampling briefly publishes every preview mix
- where: site/src/explainers/kit/player.ts:164 (Player.constructor)
- scenario: Open an explainer with the debug panel connected and change a control that rebuilds timeline tracks. Each preview mix is registered by the mix factory and sends a watched add event. The player closes it only after cueing voices and creating the solo mixes, so observers also receive gone events for mixes that are documented as off the list from the start.
- evidence: read
- severity: low
- fix:
- size: line
- cause: preview mixes are unregistered after construction
- confidence: sure

## The paused slider rounds a debugger seek down to a sample boundary
- where: site/src/explainers/kit/playhead.ts:127 (Playhead.moved)
- scenario: Pause an explainer and use the debugger to seek to 505 ms into a run. The player reads the pose and reports the mix at 505 ms, but the slider shows 500 ms because it takes the time label of the sample slot. A seek from the explainer slider to the same position preserves 505 ms.
- evidence: read
- severity: low
- fix: site/src/explainers/kit/player.ts
- size: function
- cause: sample time substituted for exact clock position
- confidence: sure

## Files read
site/src/explainers/kit/inert.ts
site/src/explainers/kit/player.ts
site/src/explainers/kit/players.ts
site/src/explainers/kit/playhead.ts
<!-- done: 9 findings, files read: 4 -->
