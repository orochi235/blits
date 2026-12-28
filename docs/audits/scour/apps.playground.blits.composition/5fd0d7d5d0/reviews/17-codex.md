## Adding an end anchor makes a voice with no matching subjects appear to play
- where: apps/playground/src/blits/clip.ts:101 (enters)
- scenario: Give a 1000 ms keys voice the target `() => false` and place its end at 500 ms. Timing leaves `shows` absent because no subjects match, but still supplies the undelayed `plays` interval. The fallback treats that interval as a visible entry and draws a bar through 500 ms. The lane should stay empty, as it does for the same target without an end anchor. The anchor is well after the cue, so the exception for an instantaneous cut does not apply.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: missing visibility treated as an instantaneous anchored cut
- confidence: sure

## A shed span child loses its skipped status when it has an end anchor
- where: apps/playground/src/blits/clip.ts:309 (clipOf)
- scenario: Use the 700 ms span in `apps/playground/test/score.test.ts` that sheds its third, ballast child, and give that child a numeric end anchor well beyond its natural end, such as 10000 ms. The span accepts the end anchor and can still shed the child. Even when timing returns `skipped: true`, the clip suppresses its skipped flag solely because the voice has an end anchor. The score should still identify a child that the fit skipped.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: authored end placement masks the engine's skipped status
- confidence: likely

## A fade-out at the cue draws a rise the engine never plays
- where: apps/playground/src/blits/clip.ts:347 (clipOf)
- scenario: Cue a 1000 ms keys voice at 100 ms with linear fades of 400 ms in and 200 ms out, and set `anchor: { out: 100 }`. The engine holds the rise at zero from the moment the fade-out starts. The clip gets no fade peak because `fadePeakOf` excludes an out at the cue, so its overlapping slopes draw a positive triangle between 100 and 300 ms. Its envelope should stay flat at zero.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/placed.ts
- size: function
- cause: fade peak omits an interruption at the start of the rise
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/desk.ts
apps/playground/src/blits/groups.ts
apps/playground/src/blits/scoreHits.ts

<!-- done: 3 findings, files read: 5 -->
