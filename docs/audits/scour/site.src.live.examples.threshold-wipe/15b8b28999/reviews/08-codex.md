## Burst leaves its canvas mounted after teardown
- where: site/src/live/examples/burst.ts:67 (demo setup)
- scenario: Stop the mounted demo → its frame loop and mix stop but the canvas remains in the root with its last pixels. Mounting again in the same root adds another canvas.
- evidence: read
- severity: medium
- fix: site/src/live/examples/burst.ts
- size: line
- cause: missing canvas removal registration
- confidence: sure

## Crossfade leaves its dots and switch mounted after teardown
- where: site/src/live/examples/crossfade.ts:52 (demo setup)
- scenario: Stop the mounted demo → its dot row and switch remain visible, but the switch listener has been removed. Mounting again in the same root adds a second switch and row.
- evidence: read
- severity: medium
- fix: site/src/live/examples/crossfade.ts
- size: line
- cause: missing DOM removal registration
- confidence: sure

## A seek while the stage is paused leaves the burst canvas at the old time
- where: site/src/live/examples/burst.ts:100 (demo setup)
- scenario: Pause the stage during a visible burst and seek in the debug panel to a different phase → the mix moves, but the canvas keeps its old sparks until playback resumes.
- evidence: read
- severity: medium
- fix: site/src/live/examples/burst.ts
- size: function
- cause: canvas painting is only registered with the paused frame loop
- confidence: sure

## A seek while the stage is paused leaves crossfade dots and switch label stale
- where: site/src/live/examples/crossfade.ts:94 (demo setup)
- scenario: Switch to Pulse, pause the stage, then seek to before the switch in the debug panel → the mix restores Wave, but the dots and switch label keep showing the Pulse state until playback resumes.
- evidence: read
- severity: medium
- fix: site/src/live/examples/crossfade.ts
- size: function
- cause: no seek listener for the pose or the switch label
- confidence: sure

## Discarded future bursts still count against the click limit
- where: site/src/live/examples/burst.ts:88 (prune)
- scenario: Click enough times to fill the burst limit, then seek to before those clicks and resume from that position. A new click is rejected by the size check even though none of those bursts is live. When a branch-changing call does discard future cues, their entries still occupy click slots until the clock passes their original times, flight durations, and retention window.
- evidence: read
- severity: low
- fix: site/src/live/examples/burst.ts
- size: function
- cause: retained bursts are counted without regard to their history branch
- confidence: sure

## Sequence wraps its score without restoring the playback rate
- where: site/src/live/examples/sequence.ts:168 (demo frame callback)
- scenario: Set a faster positive mix rate after the start and let the sequence reach its end → the seek restores the rate at the opening, so the next lap can run at the original rate until the old rate change replays. The repository's whole-score loop rule calls for a rate write after the seek so the chosen playback rate carries into the next lap.
- evidence: read
- severity: low
- fix: site/src/live/examples/sequence.ts
- size: line
- cause: missing rate write after lap seek
- confidence: sure

## Restoring a previous threshold mode leaves it off the debug panel and off the GPU folding path
- where: site/src/live/examples/threshold-wipe.ts:245 (choose)
- scenario: Start with hardMix on WebGPU, select linearLight, then seek back to hardMix → the history restores the old mix and the controls select hardMix, but the panel never lists that mix again and its grid uses CPU-probed colors. Closing a GPU mix unregisters it and shuts down its GPU side permanently, and restoring the pick only rebuilds the grid around that same side.
- evidence: read
- severity: medium
- fix: site/src/live/examples/threshold-wipe.ts
- size: design
- cause: closing mixes that the demo still intends to restore from history
- confidence: sure

## The threshold wipe retains every mode switch made while playback is paused
- where: site/src/live/examples/threshold-wipe.ts:299 (demo frame callback)
- scenario: Use the wipe's Pause button and keep switching among modes to compare a fixed position → each switch leaves another mix and pick in history. Mix time and the retention horizon stay fixed, so the frame cleanup never drops the earlier picks at that time. Retained mode state grows with the number of switches.
- evidence: read
- severity: low
- fix: site/src/live/examples/threshold-wipe.ts
- size: design
- cause: mode history is bounded only by advancing mix time
- confidence: sure

## Burst reports no failure when the canvas context is unavailable
- where: site/src/live/examples/burst.ts:69 (demo setup)
- scenario: Mount in a browser that returns null for the 2D context → the stage shows a blank canvas and still offers playback controls. The demo's failure handler never runs, so the user gets no unavailable status.
- evidence: read
- severity: low
- fix: site/src/live/examples/burst.ts
- size: line
- cause: silent return from canvas setup failure
- confidence: sure

## Sequence can close the mix the debugger is still controlling
- where: site/src/live/examples/sequence.ts:161 (demo frame callback)
- scenario: In the debugger, play the held sequence past its endpoint for long enough that the opening falls out of history. The automatic lap seek is deferred by the hold, but the next recovery path closes the watched mix and creates a different one. Closing the only listed mix frees the debugger hold, so playback escapes the debugger instead of staying attached to the same score.
- evidence: read
- severity: low
- fix: site/src/live/examples/sequence.ts
- size: function
- cause: expired-history recovery replaces a held mix
- confidence: sure

## Threshold controls update the selection without repainting a paused stage
- where: site/src/live/examples/threshold-wipe.ts:252 (start)
- scenario: Pause with the stage's outer Pause button, then choose Diagonal or drag the wipe slider. The map button shows the new selection or the slider thumb moves, but the CPU canvas keeps the old image until the outer stage is resumed. On WebGPU a map change also rebuilds the canvas context without drawing into it.
- evidence: read
- severity: medium
- fix: site/src/live/examples/threshold-wipe.ts
- size: function
- cause: control handlers invalidate or seek without requesting a render while the stage is held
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
