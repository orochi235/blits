## A duplicate start mark can hide an incorrect start timestamp
- where: apps/stress/src/scenarios/deck/build.ts:122 (checkStartMarks)
- scenario: The mark listing contains two starts for s0b1, one at the scheduled time and another earlier. The timestamp map retains only the scheduled start when it is listed last, so the deck reports no issue even though the extra start is incorrect.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: start marks collapsed by name before validation
- confidence: sure

## A deck that throws during setup leaves its mix open
- where: apps/stress/src/scenarios/deck/build.ts:67 (build)
- scenario: A fresh replay creates its mix successfully, then its initial sync or marks query throws. The caller records a failed replay, but it never received the mix and cannot close it. Setup should close resources it acquired before propagating the exception.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cleanup only available after the builder returns
- confidence: sure

## A replacement done promise can be reported late on the frame it resolves
- where: apps/stress/src/scenarios/deck/done.ts:56 (doneWatch.scan)
- scenario: A handle has been done with a resolved promise for over 60 frames, then exposes a new promise while still done, as simulated by the duplicate-completion test's handle. If the new promise resolves on the frame it appears, scan reports that it never resolved before its handler has had a chance to run. The second resolution is a duplicate, but this additional lateness diagnosis is false.
- evidence: read
- severity: low
- fix:
- size: function
- cause: timeout tracks handle state across promise replacements
- confidence: sure

## One replay exception suppresses nonfinite-pose checks for the live run and the other replay
- where: apps/stress/src/scenarios/deck/scenario.ts:115 (deck.check)
- scenario: Combine the existing oracle test cases for a live NaN and a 60 fps replay seek that throws at frame 41. The 45 fps replay still runs, but the missing 60 fps result skips the nonfinite check on both the live sample and the successful replay. The seek exception and any nonfinite values in the available samples should be reported independently.
- evidence: read
- severity: low
- fix:
- size: function
- cause: paired replay prerequisite applied to single-sample validation
- confidence: sure

## Failed BACK and jump seeks inflate the action counts
- where: apps/stress/src/scenarios/deck/script.ts:87 (presenter.act)
- scenario: A BACK or random jump reaches the throwing seek path exercised by the presenter's failed-press test. The target and total seeks stay unchanged, yet backs or jumps has already increased, so the stats can report a backward seek or jump on a run with zero successful seeks.
- evidence: read
- severity: low
- fix:
- size: function
- cause: action counters incremented before seek succeeds
- confidence: sure

## Fixed-width build cards clip in narrow browser panes
- where: apps/stress/src/scenarios/deck/view.ts:23 (draw)
- scenario: Open the deck in a browser pane about 210 CSS pixels wide. The stress layout's horizontal padding leaves a canvas under 180 pixels wide, but draw paints a 180-pixel card and uses a negative horizontal travel range. The card is clipped during the entrance and motion reverses relative to a wider pane. The card and its travel should fit the available width.
- evidence: read
- severity: low
- fix:
- size: function
- cause: card width and travel budget assume a minimum canvas width
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 6 findings, files read: 5 -->
