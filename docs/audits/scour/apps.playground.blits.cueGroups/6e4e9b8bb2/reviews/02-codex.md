## Editing a role named `__proto__` fails to create its blend
- where: apps/playground/src/blits/blend.ts:81 (setBlend)
- scenario: Give a voice the role `__proto__` and enable blending → assignment on the plain object invokes the inherited prototype setter, so pruning sees no own blend entry and the role stays unblended. Looking up arbitrary role names with blends present can also mistake inherited entries such as `constructor` for blend expressions.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: inherited properties in a role dictionary
- confidence: sure

## A solo blend can share its role with an unrelated voice
- where: apps/playground/src/blits/cueBlend.ts:39 (cueBlend)
- scenario: Blend role `walk` and add a plain voice in role `blend walk` → solo compilation puts both into the same library role, allowing the unrelated voice to take part in the blend's role handoff. Full compilation uses the library's generated blend role.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/cueGroups.ts
- size: function
- cause: generated solo roles share the authored role namespace
- confidence: likely

## Equivalent shared settings can cause a blend member to be skipped
- where: apps/playground/src/blits/blend.ts:46 (strayOf)
- scenario: Load two members whose fades are `{"in":100,"out":180}` and `{"out":180,"in":100}` → their properties have the same values, but serialization yields different strings and cueMembers reports a mismatch and drops the second voice.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: order-sensitive object comparison
- confidence: sure

## A custom fit that returns no plan leaves its child partly cued
- where: apps/playground/src/blits/fit.ts:23 (fitOf)
- scenario: Give a 100 ms span a 500 ms child and a code fit of `() => undefined` → the step runs, its return reaches the fit pipeline unchecked, and layout throws while cueing the child. The engine has already adopted and inserted the child before refitting. The playground catches a cue error but loses the child's handle and records no fault on the fit step. Code fits that fail at runtime should fall back to the incoming plan and identify the offending step.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/expr.ts
- size: function
- cause: custom fit results are trusted without validation
- confidence: sure

## A throwing solo probe can abort the playground render
- where: apps/playground/src/blits/course.ts:59 (coursesOf)
- scenario: Use a function patch that returns an object with a throwing getter for a declared channel, such as `() => ({ get scale() { throw Error('bad value') } })` with `writes: ['scale']`. The getter runs during delta validation, outside the expression wrapper. The course sampler catches the pull failure through tryPull and immediately probes the same solo unguarded, allowing the same error to escape from App's render instead of skipping the bad sample.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/spec.ts
- size: function
- cause: unguarded read after a failed pull
- confidence: likely

## A numeric channel using last disappears from its course when the voice starts late
- where: apps/playground/src/blits/course.ts:78 (coursesOf)
- scenario: Set the scale rule to `last` and cue a scale animation starting halfway across the score → before the voice starts, the probed pose has no scale, so the sample row contains undefined. It has a NaN range even though later samples vary, and the scale curve is never selected.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/ScoreLanes/track.ts
- size: function
- cause: absent channel values are used as numeric samples
- confidence: sure

## Scalar glide bounds cannot pass playground spec validation
- where: apps/playground/src/blits/spec.ts:251 (patchOf)
- scenario: Load a glide for a scalar channel with options `{"from":0,"velocity":100,"bounds":[0,1]}` → the loader accepts the numeric array and the library glide accepts it as its min/max pair, but spec validation treats bounds as an option requiring a single number and skips the voice.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: bounds is validated by the scalar options branch
- confidence: sure

## Sparse vector results pass motion and patch value validation
- where: apps/playground/src/blits/spec.ts:144 (refusalOf)
- scenario: Return `Array(2)` from an offset tween's target expression, or as the offset of a function patch → the length is right and every skips both holes, so the validation accepts the value instead of recording a fault and using the fallback. The motion and vector fold consume non-numeric axes.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: Array.every skips holes
- confidence: sure

## Tween duration expressions on color use a vector fallback
- where: apps/playground/src/blits/spec.ts:149 (fallbackOf)
- scenario: Give a color tween an `ms` expression of `() => 0` → validation rejects it as intended, but fallbackOf returns a four-element color array before checking for `ms`. The library then rejects that fallback as a duration, instead of running the tween with the fallback frame duration.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: color fallback takes precedence over duration fallback
- confidence: sure

## A rejected blend member shifts the stops of the remaining voices
- where: apps/playground/src/blits/cueGroups.ts:174 (cueMembers)
- scenario: Author three blend members at stops 0, 0.5 and 1, then enter invalid patch code in the middle member. The editor still displays all three stops, but cueMembers passes a compact two-member list to cueBlend. At 0.5 the mix now gives both surviving members half weight, while the displayed stops assign that point entirely to the rejected member. An error in a member's patch should not silently remap the other voices' weights.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueBlend.ts
- size: design
- cause: failed members are removed before signal shares are assigned
- confidence: sure

## A target expression can silently select subjects it meant to exclude
- where: apps/playground/src/blits/spec.ts:76 (specOf)
- scenario: A target expression adapted from string-valued subject data returns `"false"` for an excluded subject → the compiler's generic boolean type adds no runtime check, and the engine treats the nonempty string as an affirmative answer. The wrong return type should count as a fault and use the false fallback.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: target return values bypass the existing result validator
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

<!-- done: 11 findings, files read: 8 -->
