## Start-mark validation can hide an extra incorrect start
- where: apps/stress/src/scenarios/deck/build.ts:122 (checkStartMarks)
- scenario: If the mark query returns an early start for s0b1 and then its correct start, the earlier entry is overwritten because marks are sorted by timestamp. The check passes despite an extra start at the wrong time.
- evidence: read
- severity: low
- fix:
- size: function
- cause: validation collapses marks by name before checking them
- confidence: sure

## Headless step timings include a full pass over the benchmark's promise checker
- where: apps/stress/src/scenarios/deck/scenario.ts:71 (step)
- scenario: In a normal headless deck run, play times step before calling verify outside the measurement. Every step also scans every build handle, including those on distant slides, and the initial scan creates and subscribes to a promise per build. The step timings therefore include verification overhead that scales with total deck size.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: promise checker runs inside the timed step
- confidence: sure

## The deck's opening entrance has no replay coverage before the first press
- where: apps/stress/src/scenarios/deck/scenario.ts:64 (record)
- scenario: Run the supported headless command with deck and --frames 20. The opening build plays from frame zero, but the earliest scripted press is frame 20. Neither sampling path ever offers a checkpoint, so check returns without replaying any pose and can pass a run with wrong opening values.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/script.ts
- size: function
- cause: playback starts before the presenter exposes any replay target
- confidence: sure

## The replay sample can miss all frames inside an entrance
- where: apps/stress/src/scenarios/deck/scenario.ts:65 (record)
- scenario: After a press, the entrance lasts roughly 18–36 frames, while the next ordinary press is 60–119 frames away. Every frame in the longer settled interval competes for the same 40 anytime slots as the mid-build frames, and every entry in the other sample is settled. A run can exercise entrances but finish with checkedMid equal to zero and no finding, leaving the documented mid-build comparison unperformed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: mid-build coverage depends on an unrestricted frame reservoir
- confidence: likely

## A failed first press still schedules a purported mid-build follow-up
- where: apps/stress/src/scenarios/deck/script.ts:100 (act)
- scenario: In the paired NEXT branch, if the first seek throws, go records the failure and leaves the presenter on its previous target. Three to fourteen frames later act increments mids and issues NEXT from that old target, retrying the failed destination. The report counts a mid-build press even though the first press never started an entrance.
- evidence: read
- severity: low
- fix:
- size: function
- cause: paired press is scheduled independently of first seek success
- confidence: sure

## Files read
apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts
<!-- done: 5 findings, files read: 5 -->
