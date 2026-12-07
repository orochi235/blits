## One failed bulk pull erases every voice and group weight at that sample
- where: apps/playground/src/blits/course.ts:103 (weighing)
- scenario: Add a healthy voice and an authored function patch whose declared output getter throws on one subject. The bulk pull fails and Score Lanes records zero even for healthy voices and subjects whose weights are readable. The chart should preserve readable weights or show a gap where the frame could not be measured.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/track.ts
- size: function
- cause: whole-pull success used as a gate for every weight
- confidence: sure

## A solo blend drops the shared setting used to calculate its weights
- where: apps/playground/src/blits/cueBlend.ts:38 (cueBlend)
- scenario: Blend a 500 ms looping patch with a 1000 ms looping patch and set the blend signal to (subject, setting) => setting.pass % 2. At 750 ms the first member is on pass 1 and the second is on pass 0. The full mix evaluates the signal once from the first member and gives the second member the full share. The second member's solo evaluates the signal on its own pass and gives itself no share.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts
- size: design
- cause: solo signal evaluated in the selected member's setting
- confidence: sure

## An invalid function result still participates in a role handoff
- where: apps/playground/src/blits/spec.ts:260 (patchOf)
- scenario: Give two active voices the same role and weight 1. One writes scale 3 and the other accidentally returns a string for scale. The validator counts the fault but substitutes scale 1, so the handoff interpolates to scale 2. If the invalid channel rests by going unwritten, the healthy member keeps scale 3.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: rest inserted as a contribution before role interpolation
- confidence: sure

## Reading an authored output can throw outside the expression fault handler
- where: apps/playground/src/blits/spec.ts:248 (patchOf)
- scenario: A function patch returns an object whose color getter reads subject.char[0].toUpperCase(). On the dots stage char is empty. The callback returns successfully, then mixedDelta invokes the getter outside the compiled callback's try block. The player holds the previous bulk frame and reports a pull failure instead of counting a fault and resting the bad subject's patch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: result decoding outside the guarded callback
- confidence: sure

## A loaded empty role is silently stripped from plain voices
- where: apps/playground/src/blits/spec.ts:104 (specOf)
- scenario: Load two voices with role set to the empty string and each writing scale 2 at full weight. The loader accepts both strings and the editor sees a role as present. specOf omits the role, so the numeric contributions multiply to 4 instead of folding together as one role at scale 2.
- evidence: read
- severity: low
- fix:
- size: line
- cause: truthiness check on an optional role string
- confidence: sure

## Blend-mode color tracks use the fallback accent even when the stage uses a different color
- where: apps/playground/src/blits/course.ts:135 (tracing)
- scenario: Set the host theme's accent to #808080 and let a color-only voice screen blue over it partway through the score. The stage shows the blue component brighten. The trace composites over #7aa2ff, where the blue component is already saturated, and can discard every sample as clear, leaving no color gradient.
- evidence: read
- severity: low
- fix: apps/playground/src/app/useCourses.ts, apps/playground/src/app/App.tsx, apps/playground/src/blits/stages/Stage.tsx
- size: design
- cause: fixed compositing base in track sampling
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
