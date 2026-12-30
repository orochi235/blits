## Automatic playback corrections can discard recorded actions during a scrub
- where: apps/stress/src/scenarios/timeline/script.ts:111 (act)
- scenario: A forward scrub on a rewound tape seeks into a recorded frame where the reel is backing up below 400 ms, with a reel jump still ahead on the tape. On the next scrub frame, the head guard writes the reel's rate before seeking. The handle write records a new branch, so the forward scrub can miss the recorded jump. Scrubbing should read the recorded path, with automatic playback corrections deferred until playback resumes.
- evidence: read
- severity: medium
- size: function
- cause: playback guards run during scrubbing
- confidence: sure

## A debugger seek can count as a reversal
- where: apps/stress/src/scenarios/timeline/script.ts:128 (played)
- scenario: Run the browser stress page with `?panel` and let the reel turn backward and then forward. Use the panel to seek back into the backward segment well above the 400 ms head guard. When the next scenario frame syncs with the reel still negative, `played` compares that rate with the cached positive rate from before the seek and increments `reversals`. A seek that restores a negative rate should add zero reversals.
- evidence: read
- severity: low
- size: function
- cause: reversal baseline only resets for seeks issued by the editor
- confidence: sure

## Files read

apps/stress/src/scenarios/timeline/build.ts
apps/stress/src/scenarios/timeline/scenario.ts
apps/stress/src/scenarios/timeline/script.ts
apps/stress/src/scenarios/timeline/view.ts

<!-- done: 2 findings, files read: 4 -->
