## One pending promise can satisfy two distinct endings
- where: apps/stress/src/scenarios/deck/done.ts:124 (end)
- scenario: Using the completion sequence exercised by deck-detail.test.ts, scan a done voice whose promise is pending, then scan it revived with the same pending promise. End the revived voice before the original grace expires and resolve that same promise once. The watcher removes the first ending from its owed list and counts the sole resolution as sufficient. Both observed endings are supposed to be judged.
- evidence: read
- severity: medium
- size: design
- cause: distinct endings share one completion record
- confidence: sure

## A seek-and-sync revival can hide a stale resolved promise
- where: apps/stress/src/scenarios/deck/done.ts:197 (scan)
- scenario: In the exact-end seek sequence covered by deck-detail.test.ts, let the first done resolve and have the revived voice finish again in the very next sync, with a regression that leaves its old promise exposed. The watcher sees done on both frames and skips all revival checks because the promise is unchanged. The stale promise should fail the second ending check.
- evidence: read
- severity: medium
- size: function
- cause: promise replacement gates detection of revival
- confidence: sure

## An ending first observed after its deadline escapes the late-state check
- where: apps/stress/src/scenarios/deck/done.ts:201 (scan)
- scenario: Extend the live-past-end fixture in deck-detail.test.ts so a handle is first overdue at frame 1, stays live through frame 61, and first becomes done and resolves at frame 62. The done branch clears the overdue timestamp before checking it, so the watcher reports no failure. Frame 62 is outside the 60-frame grace, just as it would be if the handle were still live at that scan.
- evidence: read
- severity: medium
- size: function
- cause: overdue deadline checked only while still live
- confidence: sure

## Closing a deck leaves its completion watcher subscribed to seeks
- where: apps/stress/src/scenarios/deck/scenario.ts:249 (deck close)
- scenario: Retain the deck's watched entry from the registry, as the debugger does when selecting a mix, then restart the scenario. The old mix is unlisted but a seek through the retained mix can still call watch.soughtBack, and the subscription keeps the watch and all its handles reachable. The deck should remove its listener when it closes. Mix.close unregisters debugger watchers and leaves the mix itself operational.
- evidence: read
- severity: low
- size: line
- cause: onSeek unsubscribe is discarded
- confidence: sure

## Cards overlap in a short presentation viewport
- where: apps/stress/src/scenarios/deck/view.ts:19 (draw)
- scenario: Display a six-build slide in a short browser pane with a 64-pixel-high canvas, possible under the stress page's 60vh canvas sizing. Once all six builds are visible, rows are about 2.7 pixels apart but cards are at least 4 pixels high. The next card draws into the preceding row, including its label area. Visible cards should fit in separate rows.
- evidence: read
- severity: low
- size: function
- cause: minimum card height exceeds available row height
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 5 findings, files read: 5 -->
