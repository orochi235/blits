## Stagger moves hit notches away from the voice's booked hit times
- where: apps/playground/src/blits/clip.ts:138 (clipOf)
- scenario: Add a hit at 200 ms to a forward, rate-1 voice with a 100 ms stagger on every subject. The clip starts its body 100 ms after the cue, and the notch uses that body as its origin, placing the hit 300 ms after the cue. The booker timestamps the hit on the voice's undelayed clock, 200 ms after the cue.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx
- size: function
- cause: hit and subject clocks share the same drawing origin
- confidence: sure

## Color tracks misread CSS accents used by the stage and mixer desk
- where: apps/playground/src/blits/course.ts:154 (tracing)
- scenario: With a color blend mode and an accent supplied as `rgb(122, 162, 255)` or `#7af`, Stage hands the CSS token to useCourses. Tracing reads it as NaN or 0x0007af, respectively. The stage reads the resolved sRGB color through packedColor, so the track compares and composites against a different backdrop.
- evidence: read
- severity: medium
- size: line
- cause: direct hexadecimal parsing of a CSS color
- confidence: sure

## A reverse durationless function loses its score bar when staggered
- where: apps/playground/src/blits/clip.ts:189 (staggeredWindow)
- scenario: In the patch editor, set a function writing constant glow to period 0, set its voice rate to −1, and give it stagger `() => 100`. The engine sets beginless on a backward durationless function and continues evaluating it at negative local times. The clip instead treats local zero as the end and finds it 100 ms before the cue, so it marks the clip empty.
- evidence: read
- severity: medium
- size: function
- cause: beginless stagger handling requires a positive period
- confidence: sure

## A target that excludes the entire stage only empties the clip if stagger is present
- where: apps/playground/src/blits/stagger.ts:15 (delaysIn)
- scenario: Give a finite voice the target `s => s.row === 1` on a one-row dots stage. The voice reaches no subjects, yet its score still draws all its passes. Adding the equivalent zero delay `() => 0` makes the clip empty because the target is evaluated only on the stagger path.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/clip.ts, apps/playground/src/blits/score.ts
- size: function
- cause: subject inclusion is conditional on having a stagger expression
- confidence: sure

## A staggered one-shot can draw a second hit after its only pass
- where: apps/playground/src/blits/clip.ts:133 (clipOf)
- scenario: A 400 ms one-shot at rate 1 has a hit at 100 ms and two subjects staggered by 0 and 200 ms. Its subject window lasts 600 ms, so the clip supplies 1.5 visible passes to the notch renderer, which draws hits at 100 and 500 ms. The booker only schedules the first hit because the authored voice plays one pass.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/Marks.tsx, apps/playground/src/widgets/ScoreLanes/index.ts
- size: function
- cause: hit repetition uses visible subject passes instead of authored voice passes
- confidence: sure

## Files read

apps/playground/src/blits/clip.ts
apps/playground/src/blits/color.ts
apps/playground/src/blits/composition.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts
apps/playground/src/blits/weight.ts

<!-- done: 5 findings, files read: 8 -->
