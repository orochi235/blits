## The frame-loop comparison changes two clocks at different timestamps
- where: site/src/live/guides/frame-loop-grid.ts:58 (demo setup and rate input)
- scenario: move the rate slider between capped ticks → the raw and gridded lanes apply the new rate from the last display frame, while the capped lane applies it from its older sync timestamp. That changes the phase offset even after both clocks are running at the same rate. The lanes should share elapsed mix time, as required by CLAUDE.md, and differ in when they display a pose.
- evidence: read
- severity: medium
- fix: site/src/live/guides/frame-loop-grid.ts
- size: design
- cause: separately advanced mix clocks
- confidence: sure

## The patch checker leaves its previous result visible without a current flicker
- where: site/src/live/guides/patch-library.ts:212 (paint)
- scenario: enable a fault and use the panel to seek before the flicker cue → the fault buttons reset because no flicker is current, while the readout keeps the previous fault diagnostic. The readout should also reflect the absence of a current flicker.
- evidence: read
- severity: low
- fix: site/src/live/guides/patch-library.ts
- size: line
- cause: missing empty-state render
- confidence: likely

## The capped lane still does drawing work at the display frame rate
- where: site/src/live/guides/frame-loop-grid.ts:117 (count and paint)
- scenario: run the comparison at rate 1 on a 60 Hz screen → the ticker skips most capped syncs, but the outer frame still probes the capped bar in count, probes it again in paint and assigns its CSS position on every display frame. The guide describes the cap as a way to skip this work between capped updates.
- evidence: read
- severity: medium
- fix: site/src/live/guides/frame-loop-grid.ts
- size: function
- cause: rendering independent of ticker callbacks
- confidence: sure

## The pose counter counts a seek on the next sync
- where: site/src/live/guides/frame-loop-grid.ts:117 (count)
- scenario: set the rate to zero, wait for the count to drain, seek a lane to another position in the panel, then play it again → the seek paint draws the new position without updating the counter's last drawn value. On the next sync the comparison is with the old pre-seek position, so the wall-time count can include a change already drawn by the seek. The seek should leave the count alone as stated in the demo.
- evidence: read
- severity: low
- fix: site/src/live/guides/frame-loop-grid.ts
- size: function
- cause: separate last-drawn position in sync
- confidence: likely

## The physics demo freezes immediately on blur
- where: site/src/live/guides/physics.ts:166 (demo frame options)
- scenario: send a gust and switch windows while the boxes are moving → the loop stops on blur at the last moving pose because settling is disabled. CLAUDE.md requires a demo to settle its mix over 400 ms before stopping.
- evidence: read
- severity: medium
- fix: site/src/live/guides/physics.ts
- size: design
- cause: focus settling disabled
- confidence: sure

## A same-query Fetch can be swallowed by a request parked in recorded future
- where: site/src/live/guides/status-lights.ts:74 (fetchIt)
- scenario: fetch builds after the first builds request completed, hold the mix before the refetch completes, then seek to a frame before the refetch. The row shows success and idle. Press Fetch builds at that point → QueryClient deduplicates against the existing in-flight builds request, whose reply voice is parked in the future. The button creates no new cue and leaves the row idle, although Fetch for an idle row should start a request from its present state. Branch cleanup runs only after a cue has been made or when a reply is done.
- evidence: read
- severity: medium
- fix: site/src/live/guides/status-lights.ts
- size: function
- cause: live query deduplication against a parked reply
- confidence: likely

## Files read

site/src/live/guides/debugging.ts
site/src/live/guides/frame-loop-grid.ts
site/src/live/guides/patch-library.ts
site/src/live/guides/physics-spots.ts
site/src/live/guides/physics.ts
site/src/live/guides/status-lights.ts

<!-- done: 6 findings, files read: 6 -->
