## A scrub can wrap the reel and replace the history it is traversing
- where: apps/stress/src/scenarios/timeline/script.ts:114 (act)
- scenario: Start a forward scrub with the reel approaching 61,000 ms at a positive rate. Once a scrub seek takes the reel past 61,000 ms, the next scrub frame first seeks the reel handle to a random point in the first half of the score. That handle write can branch the tape if the scrub is traversing recorded future calls. The scrub should move by its requested mix-time increment and display the recorded reel position there.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/script.ts
- size: function
- cause: playback boundary handling runs during scrubs
- confidence: sure

## A reference that throws during startup leaves earlier references open
- where: apps/stress/src/scenarios/timeline/scenario.ts:75 (check)
- scenario: Run the timeline check against an engine regression that throws from the first sync of a fresh reference. The mix created for the failing sync remains open, as do any references that already started. The cleanup should cover each reference from the moment it is created, including when the engine throws at startup.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/timeline/scenario.ts
- size: function
- cause: reference initialization precedes its cleanup scope
- confidence: sure

## Files read

apps/stress/src/scenarios/timeline/build.ts
apps/stress/src/scenarios/timeline/scenario.ts
apps/stress/src/scenarios/timeline/script.ts
apps/stress/src/scenarios/timeline/view.ts

<!-- done: 2 findings, files read: 4 -->
