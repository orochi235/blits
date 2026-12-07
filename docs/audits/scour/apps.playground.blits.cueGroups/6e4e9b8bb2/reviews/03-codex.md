## A role inherited from Object.prototype is treated as a blend
- where: apps/playground/src/blits/blend.ts:36 (blendOf)
- scenario: Create an actual blend for one role, then assign a plain voice the role constructor. With a blends object present, the lookup returns Object.prototype's constructor and the compiler tries to use it as a blend expression instead of cueing the plain voice.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/blend.ts
- size: function
- cause: role lookup accepts inherited properties
- confidence: sure

## Setting a blend for the __proto__ role silently loses the expression
- where: apps/playground/src/blits/blend.ts:81 (setBlend)
- scenario: Assign a voice the role __proto__ and enable its blend. The assignment changes the temporary object's prototype. The own entries scanned by syncBlend omit the new expression, so the enabled blend disappears.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/blend.ts
- size: line
- cause: assigning an arbitrary role invokes the prototype setter
- confidence: sure

## An invalid row can reserve a name and suppress a valid cue
- where: apps/playground/src/blits/cueGroups.ts:141 (cueAll, ready)
- scenario: Put two voices with the same name in cue order and give the first an invalid patch expression. The first reserves the name before validation and never cues. The second is reported as a duplicate and cannot cue even though the mix contains no voice with that name.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts
- size: function
- cause: names are reserved before validation or successful cueing
- confidence: sure

## Removing an invalid blend member moves every remaining stop
- where: apps/playground/src/blits/cueGroups.ts:174 (cueAll, cueMembers)
- scenario: Give a three-member blend a constant signal of 0.5 and a syntax error in its middle member. The middle member is filtered out before cueing. The endpoint voices now each contribute at half weight, although 0.5 is the missing member's stop and neither endpoint contributed there before the error.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts, apps/playground/src/blits/cueBlend.ts
- size: design
- cause: filtering members before assigning equally spaced stops
- confidence: sure

## A later blend member's cue error is attributed to the first member
- where: apps/playground/src/blits/cueGroups.ts:196 (cueAll, cueMembers)
- scenario: Give the second member of a two-member blend a hit after its patch ends. The engine rejects the blend before cueing any member. The playground attaches the error to the first member, leaving the second member's panel without the error on the input that caused the rejection.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts
- size: function
- cause: blend-wide catch always blames the first member
- confidence: sure

## A no-rest number rule hides a moving channel from the score track
- where: apps/playground/src/blits/course.ts:78 (coursesOf)
- scenario: Set turn to last and add a voice that rotates after a delayed start. The solo pose has an undefined turn before the start because last has no rest. The range calculation includes those undefined samples, yielding NaN and dropping turn from the track despite its visible motion.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/course.ts
- size: function
- cause: range calculation assumes every probe returns a number
- confidence: sure

## An unwritten color can appear as a changing color track
- where: apps/playground/src/blits/course.ts:64 (coursesOf)
- scenario: With the default replace color rule, delay a function voice that writes the fully transparent OKLab value [0, 0, 0, 0]. The samples before it starts use transparent, and the later samples use oklab(0 0 0 / 0). The score classifies the two encodings as a change even though both render fully transparent.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/course.ts
- size: line
- cause: two string encodings for the same absent color
- confidence: sure

## The score sampler creates unnamed mixes
- where: apps/playground/src/blits/course.ts:32 (coursesOf)
- scenario: Open the playground score. The sampler cues and plays a full mix and solo mixes through the composition with no names, and explicitly unregisters them. The repository requires every demo mix to have a name so its behavior can be inspected through the panel.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/course.ts
- size: function
- cause: score compile omits the mix name
- confidence: sure

## Sparse expression vectors pass validation as fully populated values
- where: apps/playground/src/blits/spec.ts:144 (refusalOf)
- scenario: Enter an offset expression such as () => Array(2) in a spring's to option. The array has length two and every skips both holes, so the wrapper records no fault and passes missing components to the motion instead of falling back to the offset rest.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/spec.ts
- size: line
- cause: Array.every skips missing elements
- confidence: sure

## Non-finite function colors are converted to opaque black before validation
- where: apps/playground/src/blits/spec.ts:158 (mixedDelta)
- scenario: A color expression in a function patch returns { color: 0 / 0 }. The numeric value goes through oklab's bitwise RGB extraction, which turns NaN into zero and emits a valid opaque black vector. The shape check then accepts it, so the stage can turn black without recording a fault or using the fallback.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/spec.ts
- size: function
- cause: converts authored colors before validating numbers
- confidence: sure

## A color tween's duration fallback is a color vector
- where: apps/playground/src/blits/spec.ts:149 (fallbackOf)
- scenario: Set a color tween's ms expression to () => 0 or have it throw for one subject. The wrapper substitutes [0, 0, 0, 0] because the channel check precedes the ms check. TweenShape.ms rejects it as a non-positive duration, so the fallback throws instead of giving that subject a usable duration.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/spec.ts
- size: line
- cause: channel fallback takes precedence over duration fallback
- confidence: sure

## A custom fit can return an invalid plan and abort span layout
- where: apps/playground/src/blits/cueGroups.ts:57 (groupSpecOf)
- scenario: Give a 100 ms span a 200 ms child with default speed hints and set the first fit step to () => null. The child exceeds the budget, so the step runs. Its returned null reaches the engine's layout and throws when it reads plan.skip. The fit step supplies no fallback plan and records no fault for the invalid result.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueGroups.ts
- size: function
- cause: custom fit return shape is unchecked
- confidence: sure

## A fit step's fault counter can overwrite a voice's counter
- where: apps/playground/src/blits/cueGroups.ts:169 (cueAll, keep)
- scenario: Load a composition with a span whose ID is g, a custom fit at index zero, and a voice whose distinct ID is g span.fit.0. Both counters use the same map key, so one entry overwrites the other in cue order and the editor can show faults for the wrong expression.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/cueGroups.ts, apps/playground/src/app/FitSteps.tsx
- size: design
- cause: generated fault keys share the namespace of authored IDs
- confidence: sure

## Files read

apps/playground/src/blits/blend.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/frame.ts
apps/playground/src/blits/kit.ts
apps/playground/src/blits/spec.ts
<!-- done: 13 findings, files read: 8 -->
