## Frame-rate comparison can miss disagreement between two reference runs
- where: apps/stress/src/scenarios/timeline/scenario.ts:95 (check)
- scenario: At one checkpoint a near-rest channel reads 0 at 60 fps, 0.00000075 at 61 fps and -0.00000075 at 120 fps. Both comparisons against 60 fps pass, but the last two references disagree by 0.0000015, above the declared tolerance. The channel stays eligible for the live comparison and the frame-rate disagreement goes unreported.
- evidence: read
- severity: low
- fix:
- size: function
- cause: nontransitive tolerance compared against one reference
- confidence: sure

## A failing reference setup skips teardown of the mixes already opened
- where: apps/stress/src/scenarios/timeline/scenario.ts:75 (check)
- scenario: If a later reference fails during its initial sync or buffer allocation in a stress run, the earlier reference mixes have already been built and registered. The exception leaves the map before the cleanup block is entered, so none of the open references is closed. A reference whose setup fails after build also needs teardown.
- evidence: read
- severity: low
- fix:
- size: function
- cause: resource acquisition outside cleanup block
- confidence: sure

## A negative clip coordinate shifts unrelated clips horizontally
- where: apps/stress/src/scenarios/timeline/view.ts:19 (draw)
- scenario: clipPatch can generate a clip moving from x=20 to x=-100. As that clip passes zero, it starts moving the frame's left bound, so a different clip at x=500 moves right on the canvas even if its own coordinate stays fixed. When the negative clip leaves, the other bar shifts back. The supported coordinate range can be mapped consistently across frames.
- evidence: read
- severity: low
- fix:
- size: function
- cause: horizontal axis recomputed from current poses
- confidence: sure

## An in-progress scrub can branch the recorded timeline at a reel boundary
- where: apps/stress/src/scenarios/timeline/script.ts:111 (act)
- scenario: A scrub can seek to a historical moment just after a reverse sync crossed below 400 ms and before the following step corrected direction. At the next scrub frame, act writes reel.rate before seeking the next increment. If recorded calls lie ahead, that owner write forks the tape. A forward scrub can then miss the recorded head correction and subsequent edits it was meant to revisit. The tail jump has the same issue. Boundary playback controls should run on played frames, while the scrub itself should seek through the existing history.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: playback boundary writes run before scrub handling
- confidence: sure

## Files read

apps/stress/src/scenarios/timeline/build.ts
apps/stress/src/scenarios/timeline/scenario.ts
apps/stress/src/scenarios/timeline/script.ts
apps/stress/src/scenarios/timeline/view.ts

<!-- done: 4 findings, files read: 4 -->
