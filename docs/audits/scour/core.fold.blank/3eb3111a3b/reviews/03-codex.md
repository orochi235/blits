## An empty standalone fold adds own properties for rest-less channels
- where: src/engine/fold/stack.ts:28 (fold)
- scenario: With a kit containing an optional `label` from `last<string>()`, `Object.hasOwn(fold(channels, []), 'label')` is true and `Object.keys` includes `label`. A fresh mix probe with the same kit and no contributions omits the field, as the channel contract specifies.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unconditional assignment during rest initialization
- confidence: sure

## Standalone fold accepts a five-number ink pose as a replacement contribution
- where: src/engine/fold/stack.ts:38 (fold)
- scenario: Feed the tint from a probe of an averaging `ink()` channel into `fold` with an `ink(last())` kit. Both values are typed as `number[]`. Standalone fold silently returns the five-number tint, whereas a mix consuming the same contribution rejects it because replacement ink uses four numbers.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing replacement ink validation
- confidence: sure

## A callable rest can be mutated across folds without a copy
- where: src/engine/fold/blank.ts:42 (checkFold)
- scenario: Define a custom channel for a callable value with a writable `gain` property, created with `Object.assign(fn, { gain: 0 })`. Give it a rest, a scale, and a fold that adds to `into.gain`. With no `copy`, validation accepts the channel because the rest is a function. The fold receives the original rest and increments it, so the next subject starts from the previous subject's gain. Validation should require a copy for this rest just as it does for other values it cannot copy.
- evidence: read
- severity: low
- fix:
- size: line
- cause: copy validation excludes callable values
- confidence: sure

## Owner weight signals miss subject-scoped host values in historical projections
- where: src/engine/fold/weigh.ts:178 (ownerBase)
- scenario: With input history and a typed host, have an owner's ordinary weight signal return `setting.host.gain`. Use a child patch declaring `reads: ['gain']` so a `touch(subject)` and probe record a subject-specific gain of 0.25 at a frame whose mix-wide gain is 1. Project back to that frame. The child's setting receives the subject snapshot, but the owner's signal still reads the mix-wide gain, so its weight is 1 instead of 0.25.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: owner settings omit the per-subject history host lookup
- confidence: sure

## Files read

src/engine/fold/blank.ts
src/engine/fold/stack.ts
src/engine/fold/weigh.ts

<!-- done: 4 findings, files read: 3 -->
