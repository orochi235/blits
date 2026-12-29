## One failed replay suppresses comparison with the replay that succeeded
- where: apps/stress/src/scenarios/deck/scenario.ts:191 (check)
- scenario: Extend the existing bad-seek oracle test so the 60 fps replay throws at frame 0 and the live pose also has a wrong finite x. The 45 fps replay still supplies a valid comparison, but the checker reports only the throw and never compares the live x with that replay.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: all replays required for any finite comparison
- confidence: sure

## A debugger scrub can turn a pre-start frame into a mid-build checkpoint
- where: apps/stress/src/scenarios/deck/scenario.ts:80 (record)
- scenario: Open the stress deck with the panel, let the presenter select a later build, hold the mix, and scrub back before that build's start. The browser still runs verify while held. The old target remains in presenter.latest(), and the recorder accepts the earlier time as mid-build. This can replace genuine entrance samples with pre-start frames. Such a checkpoint also has a negative replay duration if checked.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/deck/script.ts
- size: function
- cause: cached target survives a debugger seek
- confidence: sure

## A reused resolved promise can hide a second ending between scans
- where: apps/stress/src/scenarios/deck/done.ts:192 (scan)
- scenario: Use the seek-to-end sequence in apps/stress/test/deck-detail.test.ts. First scan the voice as done and let its promise resolve. Seek back to the end boundary, where the voice revives, and let the next sync finish it before the scan. If the handle incorrectly keeps showing the old resolved promise, changed is false, so the watcher ignores the recorded seek and keeps the first ending as resolved. It should report the stale promise on the second ending.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: re-ending detection depends on the promise changing
- confidence: sure

## Reusing a pending promise lets one resolution satisfy two endings
- where: apps/stress/src/scenarios/deck/done.ts:122 (end)
- scenario: Extend the existing unresolved-ending revival test in apps/stress/test/deck-detail.test.ts. Scan a done voice with a pending promise, then scan it live after a seek back while it incorrectly retains that promise. Scan the voice done again and resolve that promise in time. end removes the earlier ending from owed and returns it as the current ending, so the watcher reports success even though the two removals had only one promise and one resolution.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pending promise reuse merges distinct endings
- confidence: sure

## An early resolution can be hidden by replacing its promise while still live
- where: apps/stress/src/scenarios/deck/done.ts:209 (scan)
- scenario: In the fake-handle watcher tests, scan a live voice at mix time 100 with an end at 1000. Before the next scan, resolve its promise and replace it with a new pending promise while the voice remains live at mix time 116 and no seek occurred. The watcher opens an inferred ending for the old promise, so its handler marks a successful completion. It should report that the promise resolved while the voice was still live.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: promise identity alone is treated as evidence of removal
- confidence: sure

## A seek that moves the mix and then throws leaves the old checkpoint target active
- where: apps/stress/src/scenarios/deck/script.ts:68 (go)
- scenario: Extend the existing failed-press test so its seek spy calls the real seek and then throws, matching the committed-failure path in src/engine/history/seek/entry.ts. The presenter records the error but preserves the previous target even though the mix moved. The next verify can sample the new pose under the old target. The script already clears these targets when it detects a wrong landing without a throw.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek exception assumed to imply rollback
- confidence: sure

## A build that finishes early can pass both deck checks
- where: apps/stress/src/scenarios/deck/done.ts:189 (scan)
- scenario: Use the existing fake-handle watcher with a scheduled end of 1000. At mix time 500 the build reports done and resolves, and stays done through 1000. The watcher accepts it because it checks the scheduled time only for voices that are still active. If the engine retires the same build early in the live and fresh decks, the replay comparison also agrees. The deck promises that builds hold their finished poses until the slide ends.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no lower bound on accepted completion time
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 7 findings, files read: 5 -->
