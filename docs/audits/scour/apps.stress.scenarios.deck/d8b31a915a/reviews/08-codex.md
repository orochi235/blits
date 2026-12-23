## Presenter and replay seek to calculated times instead of the deck's start marks
- where: apps/stress/src/scenarios/deck/script.ts:51 (go)
- scenario: If the engine reports a build start later than the expected timestamp, the presenter still seeks to the earlier calculated time. The fresh replay repeats that calculated seek. The mark check reports a discrepancy, but the run never exercises the documented operation of seeking to the actual mark, so its pose comparisons cannot verify that operation.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/deck/build.ts, apps/stress/src/scenarios/deck/scenario.ts
- size: design
- cause: expected times reused as seek targets
- confidence: sure

## The second press runs even when the first press failed
- where: apps/stress/src/scenarios/deck/script.ts:100 (act)
- scenario: When a NEXT seek throws in the double-press branch, go leaves the presenter on the previous build. Three to fourteen frames later the scheduled press increments mids and retries NEXT from that previous build. No first entrance was started for the follow-up to interrupt, so the run counts a retry as a mid-build interruption.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unconditional follow-up after a failed seek
- confidence: sure

## The replay sample can fill with settled frames while mid-build frames go unchecked
- where: apps/stress/src/scenarios/deck/scenario.ts:61 (record)
- scenario: Once an entrance settles, latest() still returns that press on every frame until the next successful press. Those frames compete in the same 40-slot reservoir as frames while the entrance is playing. A long run with many settled frames can therefore lose its mid-build checkpoints even though the README promises sampling at mid-build frames, and check() accepts zero mid-build comparisons.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: no reserved mid-build coverage
- confidence: sure

## A short run can pass without ever comparing the deck with a fresh replay
- where: apps/stress/src/scenarios/deck/scenario.ts:79 (check)
- scenario: Run the supported CLI with deck --frames 20. The first press cannot occur before frame 20 and the runner stops at frame 19, so both reservoirs stay empty. If the marks are correct, check() returns no findings even though it verified no replay poses and checked stays zero. The result should expose the missing comparison coverage.
- evidence: read
- severity: low
- fix:
- size: line
- cause: empty samples treated as successful verification
- confidence: sure

## Setup exceptions leave the partially built mix registered
- where: apps/stress/src/scenarios/deck/build.ts:67 (build)
- scenario: If the engine throws during cue setup, the initial sync, or the start-mark query, the mix has already registered itself. Both the live scenario and the fresh replay acquire their cleanup handle only after build returns, so neither closes this mix. During replay checks a recurring setup failure can leave a separate stale registration for each attempted replay.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cleanup ownership starts after fallible setup
- confidence: sure

## The done checker drops unresolved completions at the end of the run
- where: apps/stress/src/scenarios/deck/done.ts:58 (scan)
- scenario: End a run on the frame a slide's builds enter done. If a completion promise remains pending, the runner yields and calls check, which copies the findings array. No later scan can reach the grace threshold, so the run reports neither the unresolved completion nor the fact that its grace window went unchecked.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/deck/scenario.ts
- size: function
- cause: no final accounting for outstanding completions
- confidence: sure

## Files read

apps/stress/src/scenarios/deck/build.ts
apps/stress/src/scenarios/deck/done.ts
apps/stress/src/scenarios/deck/scenario.ts
apps/stress/src/scenarios/deck/script.ts
apps/stress/src/scenarios/deck/view.ts

<!-- done: 6 findings, files read: 5 -->
