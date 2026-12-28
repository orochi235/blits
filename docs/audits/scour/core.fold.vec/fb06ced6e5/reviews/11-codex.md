## A variable-width replacement member is accepted and then treated as a scalar
- where: src/engine/fold/vec/vec.ts:174 (vec)
- scenario: Pack the numeric-array replacement used in test/engine/fold/stack.test.ts into `vec([last<number[]>(), sum()])`. The signature accepts a packed contribution such as `[10, 20, 3]`, but the replacement has neither a rest nor a registered width. The first axis goes to `last`, axis 1 goes to `sum`, and the actual sum contribution at axis 2 disappears. This form needs the same type refusal already applied to bare tuple replacements.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: array replacement guard exempts unbounded array types
- confidence: sure

## Packing a channel discards its documented rest comparison
- where: src/engine/fold/vec/members.ts:96 (restsIn)
- scenario: A numeric channel implements the documented `equals` callback to treat offsets within 0.01 of its rest as resting, for example to ignore sensor jitter. A contribution of 0.005 is at rest on the channel alone, but reports active when put into `vec(2, channel)` with the other axis at zero. The member comparison uses blits's fixed tolerance and never calls the member's callback.
- evidence: read
- severity: low
- fix: src/engine/fold/vec/vec.ts, src/engine/fold/fold.ts, src/engine/lanes/lanes.ts
- size: design
- cause: packed rest equality bypasses the member's equality
- confidence: sure

## Grouping a sum and a replacement inside a heading vector turns the sum into a replacement
- where: src/engine/fold/vec/axes.ts:198 (resolveMembers)
- scenario: With lanes off, cue two full-weight voices in the same role on `vec([angle(), vec([sum(), last<number>()])])`, writing `[350, 10, 1]` and `[10, 30, 2]`. The heading resolves by circular mean, but the inner vector has no turn and no overall rest, so the second voice wins for both inner axes. The sum axis is 30 instead of 20, which the same role produces with `vec([angle(), sum(), last<number>()])`.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: nested member descent requires a heading in the nested vector
- confidence: sure

## A packed ordered ink tween interpolates the stored RGB layers instead of turning the hue
- where: src/engine/fold/vec/memberspace.ts:65 (spaceOfMembers)
- scenario: Pack `ink(overlay({ layers: 1 }))` next to `sum()`, and tween between the full-width red and blue stacks produced by the ink channel's `scale(oklab(rgb), 1)`. Each stack has six numbers, while the ink hue space has four. The width check discards the hue space, leaving the tween to interpolate the stored linear-RGB layer components directly. The packed ink therefore differs from the hue travel the same member supplies through its own `lerp`.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/spaces.ts, src/values/color/stacked-modes.ts
- size: design
- cause: packed ordered ink has no stored-width hue solver
- confidence: sure

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/member-value.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts
src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 4 findings, files read: 6 -->
