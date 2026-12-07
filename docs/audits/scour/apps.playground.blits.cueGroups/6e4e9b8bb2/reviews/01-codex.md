## Ordinary roles matching Object.prototype are treated as blends
- where: apps/playground/src/blits/blend.ts:36 (blendOf), apps/playground/src/blits/blend.ts:81 (setBlend)
- scenario: Enter the role constructor in a composition with another blended role → the inherited constructor is returned as a blend expression, so the ordinary role takes the blend compile path. Trying to blend a role named __proto__ on a fresh object instead changes the object's prototype and leaves no own entry for syncBlend to keep.
- evidence: read
- severity: medium
- size: function
- cause: inherited property lookup and assignment on a role dictionary
- confidence: sure

## The score drops a moving numeric channel when it has an unwritten sample
- where: apps/playground/src/blits/course.ts:78 (coursesOf)
- scenario: Set turn to the last rule and cue a turn-only patch that starts 500 ms into the composition → the early solo probes return undefined for turn, so both extrema are NaN and the score never plots the later turn motion.
- evidence: read
- severity: medium
- size: function
- cause: extrema include samples from rest-less channels before they are written
- confidence: sure

## A failed solo pull can still crash score generation
- where: apps/playground/src/blits/course.ts:59 (coursesOf)
- scenario: Author a function patch whose returned object has a turn getter that throws for a particular subject → the pull catches the error, then the unprotected probe for that subject evaluates the same patch. The score is computed during App render, so the exception escapes the player’s error handling.
- evidence: read
- severity: medium
- size: function
- cause: the direct probe bypasses the guarded pull
- confidence: likely

## An invalid color tween duration falls back to a color vector
- where: apps/playground/src/blits/spec.ts:149 (fallbackOf)
- scenario: Give a color tween an ms expression that returns 0 or throws for one subject → the compiler substitutes [0, 0, 0, 0], which fails TweenShape.ms's positive-duration check during sampling. The same error for a numeric channel uses a frame's duration and keeps playing.
- evidence: read
- severity: medium
- size: line
- cause: color fallback takes precedence over the duration option
- confidence: sure

## NaN in an authored color silently becomes opaque black
- where: apps/playground/src/blits/spec.ts:158 (mixedDelta), apps/playground/src/blits/spec.ts:211 (patchOf)
- scenario: A function patch calculating a color from subject data returns NaN → the RGB conversion uses bitwise operations and produces a valid opaque black OKLab value. The function patch’s validation then accepts it instead of reporting the invalid value and resting the channel.
- evidence: read
- severity: medium
- size: function
- cause: RGB conversion happens before authored scalar validation
- confidence: sure

## A rejected later blend member can leave an untracked voice in the mix
- where: apps/playground/src/blits/cueGroups.ts:189 (cueMembers)
- scenario: Give two blended voices A and B a shared start anchor following B → cueing A can wait for a future B, but cueing B rejects the self-anchor. The already-cued A remains in the mix and can be found by anchors, while cueMembers records neither its handle nor its patch.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts, src/engine/time/place.ts
- size: design
- cause: blend preflight omits placement checks that can fail after earlier members are inserted
- confidence: sure

## A scalar glide cannot use a numeric bounds pair
- where: apps/playground/src/blits/spec.ts:251 (patchOf)
- scenario: Load a glide on turn with opts.bounds set to [0, 360], a value representable in PatchSource and accepted by blits glide → the compiler reports that bounds takes a number and leaves the voice out.
- evidence: read
- severity: low
- size: function
- cause: every non-subject option is treated as a scalar
- confidence: sure

## An invalid member shifts the remaining blend stops
- where: apps/playground/src/blits/cueGroups.ts:174 (cueMembers)
- scenario: Blend three voices at stops 0, 0.5 and 1, then introduce a syntax error in the middle voice's patch → readiness removes that voice before cueing, so the third voice now contributes half weight at 0.5 while the UI still shows the original three stops. A setting that selected the middle voice now mixes two different voices.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/cueBlend.ts, apps/playground/src/app/BlendField.tsx
- size: design
- cause: cueing indexes a filtered member list while the editor indexes the authored list
- confidence: sure

## A fit callback that forgets to return can abort layout
- where: apps/playground/src/blits/cueGroups.ts:57 (groupSpecOf), apps/playground/src/blits/fit.ts:23 (fitOf)
- scenario: Give an over-budget span a code fit step such as (span, kids, plan) => { plan.allow = 100 } → the callback returns undefined without throwing, pipe forwards it, and the engine's fit check tries to read fields from it. The error bypasses the step fault counter and aborts the layout instead of retaining the incoming plan.
- evidence: read
- severity: medium
- size: function
- cause: code fit steps guard thrown exceptions but accept invalid return values
- confidence: sure

## Equivalent named marks can cause a blend member to be refused
- where: apps/playground/src/blits/blend.ts:46 (strayOf)
- scenario: Import two voices in one blend with the same mark times, one ordered as {"rise":100,"peak":200} and the other as {"peak":200,"rise":100} → the second voice is rejected for a shared marks mismatch even though both maps name the same times.
- evidence: read
- severity: low
- size: function
- cause: serialized object property order is used as value equality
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

<!-- done: 10 findings, files read: 8 -->
