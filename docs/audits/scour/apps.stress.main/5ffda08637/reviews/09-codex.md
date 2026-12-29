## A killed run on a shared root stays exempt from retention forever
- where: apps/stress/src/dirs.ts:45 (active)
- scenario: Run a fleet-sized workload on host A with a shared output root and kill it before its finally block runs. Later runs on host B still treat A's leftover .active marker as proof of a live process after the heartbeat has expired. Repeated interrupted fleet runs can leave arbitrarily many captures that host B never prunes.
- evidence: read
- severity: medium
- fix: apps/stress/src/run.ts
- size: design
- cause: foreign active markers never expire
- confidence: sure

## Canceling Restart can silently discard a committed edit
- where: apps/stress/src/main.ts:175 (edited)
- scenario: Change the seed, press and hold Restart to move focus out of the input, then drag outside the button and release. The input's change event is suppressed during pointerdown and no button click follows. The input displays the new seed while the workload continues, and even auto-loops, with the old seed.
- evidence: read
- severity: low
- size: function
- cause: suppressed change has no cancellation path
- confidence: sure

## The cue desk accepts sizes that can exhaust the tab before playback
- where: apps/stress/src/registry.ts:59 (scenarios.cues)
- scenario: Enter size 100 in the cue desk's browser picker, a size the same picker accepts for heatmap. The size check admits it and the cue sheet synchronously builds 50,000 arrays of 4,800 doubles each, about 1.92 GB of cue levels alone, before the first frame. On a memory-constrained tab this can kill playback instead of rejecting the size and keeping the prior run.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/cues/script.ts
- size: function
- cause: no cap on quadratic cue-sheet allocation
- confidence: sure

## Recorder completion can hang after the writable side has flushed
- where: apps/stress/src/records.ts:22 (createRecorder)
- scenario: Pass a Node PassThrough as the Writable to collect a small capture in memory. Write a record, await recorder.end(), then read the buffered result. The writable side finishes, but finished() also waits for the readable side to be consumed, so end() never returns and the caller never gets to read the result.
- evidence: read
- severity: low
- size: line
- cause: stream completion waits on both sides of a duplex
- confidence: sure

## Dense tile views can show background through fully covered areas
- where: apps/stress/src/paint.ts:37 (edges)
- scenario: Run a large heatmap in a small canvas at device pixel ratio 1, such as 100,000 cells in a roughly 370 by 180 pixel canvas. Tiles are narrower or shorter than a backing pixel and use fractional edges. Drawing the touching tiles as separate source-over fills can blend each partial-pixel coverage over the previous fill, leaving background contribution even where the tiles fully cover the pixel together. This can darken a uniformly colored region or give it a grid pattern.
- evidence: read
- severity: low
- size: design
- cause: fractional tile covers are composited separately
- confidence: likely

## Files read

apps/stress/src/app.css
apps/stress/src/digest.ts
apps/stress/src/dirs.ts
apps/stress/src/flags.ts
apps/stress/src/main.ts
apps/stress/src/paint.ts
apps/stress/src/play.ts
apps/stress/src/records.ts
apps/stress/src/registry.ts
apps/stress/src/run.ts

<!-- done: 5 findings, files read: 10 -->
