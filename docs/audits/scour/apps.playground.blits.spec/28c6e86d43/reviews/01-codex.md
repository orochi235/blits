## Course sampling skips a composition endpoint just past a 60 Hz frame
- where: apps/playground/src/blits/course.ts:56 (frames)
- scenario: Load a composition of length 1000.00000001 ms. Subtracting the epsilon before rounding makes frame 60 the last frame, and its timestamp remains 1000 ms. The final sample therefore misses the composition's end, including any voice that starts at that end.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/course.ts
- size: line
- cause: epsilon rounds away the terminal partial frame
- confidence: sure

## Blend modes in score tracks use the default blue even when the stage uses the theme accent
- where: apps/playground/src/blits/course.ts:135 (tracing)
- scenario: Open a score with a color-only voice that fades in a multiply color, under a theme whose accent differs from #7aa2ff. The stage composites the color over its measured accent while the score gradient composites it over #7aa2ff, so the gradient shows different colors across the fade.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/course.ts, apps/playground/src/app/useCourses.ts, apps/playground/src/blits/stages/Stage.tsx
- size: design
- cause: score tracing hardcodes the blend backdrop
- confidence: sure

## A generated blend role can absorb an unrelated voice with the same authored role
- where: apps/playground/src/blits/cueBlend.ts:35 (cueBlend)
- scenario: Put a two-voice blend first in a composition with no announced marks, then add an ordinary voice with role `blend:1`. The full mix's first blend receives that generated role and the fold groups the ordinary voice with both blend members. At full weight an unrelated voice can replace the blend in a role handoff. The solo mixes use the authored blend role and show the voices as separate groups.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueBlend.ts, src/engine/mix/mixer.ts
- size: design
- cause: generated and authored roles share a string namespace
- confidence: sure

## Duplicate writes in an imported function patch fold the same value twice
- where: apps/playground/src/blits/spec.ts:264 (patchOf)
- scenario: Import a function patch whose writes are `["turn", "turn"]` and whose at function returns `{ turn: 30 }`. The loader accepts both entries. The general fold visits the turn slot twice and the default sum rule produces 60 degrees from one voice.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/spec.ts, apps/playground/src/blits/load.ts
- size: line
- cause: function patch writes are passed through without deduplication
- confidence: sure

## A function patch with all write boxes unchecked compiles but fails to reload
- where: apps/playground/src/blits/spec.ts:264 (patchOf)
- scenario: Uncheck the last channel in a function patch's writes editor. The spec passes the empty array to blits and reports no field error, while the loader rejects a saved composition containing that same patch. The editor and loader disagree about whether a patch can write zero channels.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/spec.ts, apps/playground/src/app/PatchPanel.tsx, apps/playground/src/blits/load.ts
- size: function
- cause: function patch construction and loading use different writes validation
- confidence: sure

## A blend signal with a missing return silently disables every member
- where: apps/playground/src/blits/cueBlend.ts:35 (cueBlend)
- scenario: Enter `(s) => { s.col / 4 }` as the signal for a two-voice blend. The expression compiles, but returns undefined. Both share calculations yield NaN and the blend contributes nothing. The blend fault counter stays at zero because the expression did not throw and its output was never validated. A standalone weight expression with the same mistake records a fault.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueBlend.ts, apps/playground/src/blits/cueGroups.ts, apps/playground/src/blits/spec.ts
- size: function
- cause: blend signal results bypass weight validation
- confidence: sure

## Files read

apps/playground/src/blits/color.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/frame.ts
apps/playground/src/blits/kit.ts
apps/playground/src/blits/spec.ts
apps/playground/src/blits/weight.ts

<!-- done: 6 findings, files read: 7 -->
