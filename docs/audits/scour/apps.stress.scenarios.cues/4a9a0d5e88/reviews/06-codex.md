## GO leaves superseded BACK voices in the live voice count
- where: apps/stress/src/scenarios/cues/scenario.ts:108 (go)
- scenario: Give cueDesk a manual sheet that plays two cues, presses BACK, then presses GO 750 ms into the 1500 ms crossfade. GO sets the outgoing cue's weight to zero and forgets its handle, so stats().voices still counts the outgoing voices for the remaining 750 ms. The reference clears all old parts on GO, and the scenario immediately retires the other superseded voices.
- evidence: read
- severity: low
- fix:
- size: function
- cause: muting a fading voice leaves its lifetime intact
- confidence: sure

## A short canvas inverts the fixture level bars
- where: apps/stress/src/scenarios/cues/view.ts:18 (draw)
- scenario: Shrink the browser viewport until the stress canvas is 25 CSS pixels tall. The fixed insets put the bottom at 3 and the top at 8, so the fixture backgrounds have negative heights and a higher level grows down from the baseline. The drawing should fit the available height and grow up from the baseline.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed vertical insets exceed the canvas height
- confidence: sure

## The reference starts a frame-zero GO one frame early
- where: apps/stress/src/scenarios/cues/model.ts:93 (step)
- scenario: Use the same manual cue sheet shape as the cue desk tests, with one 320 ms cue at hue 100, and schedule its first GO on frame 0. The desk's first sync reads that cue at elapsed 0. The reference timestamps GO at -16.67 ms, expects hue about 5.21 at frame 0, and reports a mismatch on a correct engine.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the reference assumes frame zero has a previous sync
- confidence: sure

## Files read

apps/stress/src/scenarios/cues/model.ts
apps/stress/src/scenarios/cues/scenario.ts
apps/stress/src/scenarios/cues/script.ts
apps/stress/src/scenarios/cues/view.ts

<!-- done: 3 findings, files read: 4 -->
