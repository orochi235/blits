## Stopping the crossfade demo leaves its controls and dots mounted
- where: site/src/live/examples/crossfade.ts:52 (demo setup)
- scenario: Stop the mounted example while retaining its root, then mount it again → the old dots and inert switch remain alongside the new controls. Both elements appended by setup should be removed by its teardown.
- evidence: read
- severity: medium
- fix: site/src/live/examples/crossfade.ts
- size: line
- cause: missing DOM teardown registration
- confidence: sure

## The sequence skips the required focus-loss settle
- where: site/src/live/examples/sequence.ts:177 (demo frame registration)
- scenario: Switch windows while the bars are moving → the loop stops at the current poses because its clock wrapper has no gain and the options supply no settle target. The active sequence mix should fade to rest before frames stop and rise on return.
- evidence: read
- severity: medium
- fix: site/src/live/examples/sequence.ts
- size: line
- cause: clock wrapper hides the active mix from loop settling
- confidence: sure

## Replacing a burst's recorded future leaves its sparks in the draw list
- where: site/src/live/examples/burst.ts:89 (prune)
- scenario: Make a burst, seek back to a frame before that click in the debug panel, and click on the new branch. Repeat within the same short timeline interval → each replaced future leaves its spark array and handle in `bursts`. The live-voice cap does not count those entries, and the age check cannot remove them while their timestamps are still ahead. The draw list grows on every branch replacement and should release entries the tape can no longer replay.
- evidence: read
- severity: low
- fix: site/src/live/examples/burst.ts
- size: design
- cause: pruning checks timestamp age only
- confidence: sure

## Mode changes accumulate mixes indefinitely while the wipe is paused
- where: site/src/live/examples/threshold-wipe.ts:317 (demo frame callback)
- scenario: Pause the sweep and repeatedly switch between hardMix and vividLight while leaving the demo running → every switch creates a mix and a sweep at the same mix timestamp. The transport can age out frames during that pause, but the example's timestamp-only pruning keeps every pick there, retaining its mix and sweep and scanning the growing list during focus settling. Picks whose frames have expired should be released once they are no longer needed to restore a reachable frame.
- evidence: read
- severity: medium
- fix: site/src/live/examples/threshold-wipe.ts
- size: design
- cause: pick eviction ignores frame expiry at a fixed timestamp
- confidence: sure

## Releasing the pointer resumes the sequence while a scrub key is still down
- where: site/src/live/examples/sequence.ts:117 (end)
- scenario: Drag the slider, hold an arrow key while it has focus, and release the pointer before releasing the key → the pointer handler clears the hold and rebases even though the key remains in `keysDown`. Playback advances before the next repeating input seeks again. The sequence should stay held until both inputs are released.
- evidence: read
- severity: low
- fix: site/src/live/examples/sequence.ts
- size: line
- cause: pointer release ignores active scrub keys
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

<!-- done: 5 findings, files read: 8 -->
