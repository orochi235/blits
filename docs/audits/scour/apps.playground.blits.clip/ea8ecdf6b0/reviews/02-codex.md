## Target-only clips skip batches of stage subjects
- where: apps/playground/src/blits/clip.ts:93 (taken)
- scenario: On the 8-column dots stage from the marks-and-hits preset, change the count voice's target to `(s) => s.index === 1`. Its voice reaches the second dot in playback, but the score tests index 0 and then jumps to index 8, incorrectly marking the clip unmatched.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts
- size: line
- cause: batch size grows before the offset advances
- confidence: sure

## The score draws a staggered fade-in before any subject starts fading in
- where: apps/playground/src/blits/clip.ts:328 (clipOf)
- scenario: Set a 400 ms keys voice at score time 0 to `stagger: { code: '() => 300' }` and give it a 200 ms fade-in. The bar starts at 300 ms at full height because the score starts its fade at the cue. The engine starts every dot's fade at 300 ms, so the bar should rise from 300 to 500 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: function
- cause: cue entry doubles as the subject's fade origin
- confidence: sure

## A nearer group cut hides an enclosing group's active fade
- where: apps/playground/src/blits/scoreHeaders.ts:115 (cutUnder)
- scenario: Put a looping voice inside a group anchored to end at 800 ms with no fade, and nest that group inside one anchored to end at 1000 ms with a 600 ms fade-out. The engine attenuates the voice from 400 ms until the inner group cuts it at 800 ms. The score picks the inner group's zero-fade cut and draws the voice at full height up to 800 ms.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/scoreHeaders.ts, apps/playground/src/blits/score.ts, apps/playground/src/widgets/ScoreLanes/index.ts, apps/playground/src/widgets/ScoreLanes/geometry.ts
- size: design
- cause: one earliest cut represents every enclosing fade
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/placed.ts
apps/playground/src/blits/scoreHeaders.ts
apps/playground/src/blits/scoreHits.ts

<!-- done: 3 findings, files read: 4 -->
