## Function patches accept arrays where the authoring format requires packed RGB
- where: apps/playground/src/blits/spec.ts:248 (patchOf)
- scenario: Declare a function patch that writes color and returns `{ color: [0, 0, 0, 1] }`. The playground applies opaque black without recording a fault. Authored color must be an integer in the packed RGB range, as it is for keys.
- evidence: read
- severity: medium
- size: function
- cause: authored colors are checked using the folded value's shape
- confidence: sure

## Score weights and color traces can be joined to a different sampling grid
- where: apps/playground/src/blits/course.ts:184 (tracksOf)
- scenario: Sample one composition with `weighing(c, subjects, 241)` and `tracing(c, subjects, 0, 2)`, then pass both results to `tracksOf`. The final trace value is paired with the second weight timestamp near the beginning, even though the trace value was sampled at the end.
- evidence: read
- severity: low
- size: function
- cause: trace rows are attached by index without checking their sampling grid
- confidence: sure

## A solo can compute a different blend share for the same member and frame
- where: apps/playground/src/blits/cueBlend.ts:38 (cueBlend)
- scenario: Give two looping members periods of 400 ms and 800 ms, and use `(s, set) => set.pass % 2` as the blend signal. At 500 ms, the full blend can read pass 1 from its first member and give the second member full weight. In the second member's solo, the signal reads that member's pass 0, giving it zero weight. The solo should use the same share as the full blend.
- evidence: read
- severity: medium
- size: design
- cause: the solo evaluates the shared signal on the selected member's setting
- confidence: sure

## The score uses a fixed backdrop for color modes that depend on the stage theme
- where: apps/playground/src/blits/course.ts:135 (tracing)
- scenario: Set the stage accent to a different hex color through `--wzl-accent` and play a red voice under multiply. The stage composites over that accent, while the score still composites over `#7aa2ff`. Both the displayed hue and whether a sample is classified as clear can diverge.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stages/Stage.tsx, apps/playground/src/app/App.tsx, apps/playground/src/app/useCourses.ts
- size: design
- cause: the trace hardcodes the fallback palette
- confidence: sure

## The score turns a short rotation into a large reverse jump
- where: apps/playground/src/blits/course.ts:194 (tracksOf)
- scenario: Select the angle rule and key turn from 170 to 190 degrees. Blits folds those poses through the equivalent values just below 180 and just above -180. The score draws a steep reverse jump and judges it as almost 360 degrees of motion, even though the stage rotates smoothly by 20 degrees.
- evidence: read
- severity: medium
- size: function
- cause: wrapped angle samples are treated as linear numbers
- confidence: sure

## An exception while reading a function patch result bypasses the voice fault counter
- where: apps/playground/src/blits/spec.ts:248 (patchOf)
- scenario: Return `{ get glow() { throw new Error("missing glow") } }` from a function patch that writes glow. The expression successfully returns the object, then the playground's validation throws while reading the getter outside the expression guard. The bulk pull fails and the previous stage frame stays visible instead of recording the voice fault and continuing with the other voices.
- evidence: read
- severity: low
- size: function
- cause: reading and validating returned properties happens outside the runtime fault guard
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
