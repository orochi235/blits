## Short runs lose in-run oracle coverage to duplicate frame picks
- where: apps/stress/src/scenarios/rig/scenario.ts:37 (rig)
- scenario: Run the rig with 30 frames using the runner's frame override. The rig draws 30 frame indices with replacement and checks each distinct index once, so on average only about 19 frames are checked even though all 30 are available. A bad pose confined to a skipped measured frame can escape the oracle.
- evidence: read
- severity: low
- fix:
- size: function
- cause: sampling with replacement before deduplication
- confidence: sure

## A wide canvas can reserve columns for characters that do not exist
- where: apps/stress/src/scenarios/rig/view.ts:42 (draw)
- scenario: Draw a one-character rig on the 400-by-80 canvas used in the rig view test. The grid allocates two columns, puts the only character at x=100, and leaves the whole right half empty. The only figure should be centered in the single occupied column. At wider aspect ratios the phantom columns can also unnecessarily shrink the figure.
- evidence: read
- severity: low
- fix:
- size: line
- cause: column count is uncapped by character count
- confidence: sure

## Rechecking a completed rig extends the run and mutates the previous report
- where: apps/stress/src/scenarios/rig/scenario.ts:270 (check)
- scenario: Play all the frames, save the result of check(), then call check() again to inspect the completed run. It advances the same rig through another 30 checkpoint intervals and increments its stats. If the run exceeds a detail cap, it also appends another overflow summary to the same array returned by the first call, so the saved report changes under the caller and includes duplicate summaries.
- evidence: read
- severity: low
- fix:
- size: function
- cause: final verification reruns against live state and returns its mutable accumulator
- confidence: sure

## Files read

apps/stress/src/scenarios/rig/clips.ts
apps/stress/src/scenarios/rig/expect.ts
apps/stress/src/scenarios/rig/scenario.ts
apps/stress/src/scenarios/rig/view.ts

<!-- done: 3 findings, files read: 4 -->
