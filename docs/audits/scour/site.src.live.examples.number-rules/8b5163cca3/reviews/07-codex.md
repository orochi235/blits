## Number rules leaves completed grids allocated if startup fails partway
- where: site/src/live/examples/number-rules.ts:291 (start)
- scenario: If the browser supplies WebGPU contexts for the first thumbnails but refuses a later one, gpuGrid throws while building the array. The demo removes its DOM and closes the mix, but never destroys the earlier grids or unconfigures their contexts. A throw during the initial large-grid setup also skips the cleanup registration for the completed thumbnails and picks.
- evidence: read
- severity: low
- fix:
- size: function
- cause: teardown registered after fallible allocations
- confidence: sure

## Number rules starts the sweep at an arbitrary point in its pass
- where: site/src/live/examples/number-rules.ts:259 (start)
- scenario: Mount the demo when the document's animation clock is about 2500 ms old. The discs are cued at mix time zero before the first transport sync, so the opening frame is near the right end of the sweep and the slider starts near its midpoint. Starting a new demo should start the sweep at its left endpoint, independently of how long the document has been open.
- evidence: read
- severity: low
- fix:
- size: line
- cause: sweep cued before first transport sync
- confidence: sure

## Number rules can restore a large preview at permanently reduced gain
- where: site/src/live/examples/number-rules.ts:362 (start)
- scenario: Let the demo settle on blur, return to the window and pick a different rule during the 400 ms rise. The outgoing large mix keeps its gain from partway through the rise because only the current pick participates. After focus has fully returned, seek back to the outgoing pick in the debug panel. The thumbnails have full gain while the restored large preview still folds at its old reduced gain, and ordinary playback does not repair it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: focus settling omits retained preview mixes
- confidence: sure

## Retheme can jump across hues when switching from Teal to Cycle
- where: site/src/live/examples/retheme.ts:170 (pick)
- scenario: Select Teal, let the handoff finish, and select Cycle. The entering cycle starts at 0 degrees and moves through about 31.5 degrees during the 700 ms handoff. It crosses the opposite of Teal's OKLab hue while both voices contribute. The role recomputes the shortest arc each frame and flips its interpolation across the circle at that crossing, so the displayed colors jump during what should be a continuous handoff.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: moving destination crosses the shortest-arc branch boundary
- confidence: sure

## White balance can open under cool light instead of starting warm
- where: site/src/live/examples/white-balance.ts:152 (start)
- scenario: Mount the demo when the document's animation clock is about 5000 ms old, for example after a slow GPU startup. Both voices are cued at mix time zero before the first sync, so the initial frame is already near the cool key. A fresh demonstration of the warm-to-cool drift should begin at the warm key regardless of when it mounts.
- evidence: read
- severity: low
- fix:
- size: line
- cause: drift cued before first transport sync
- confidence: sure

## Files read

site/src/live/examples/burst.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/retheme.ts
site/src/live/examples/white-balance.ts
<!-- done: 5 findings, files read: 4 -->
