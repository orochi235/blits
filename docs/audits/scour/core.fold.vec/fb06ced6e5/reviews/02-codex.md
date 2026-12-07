## A one-element vector member receives numbers instead of arrays
- where: src/engine/fold/vec/vec.ts:164 (vec)
- scenario: `vec([vec(1, sum()), sum()]).merge([2, 3], [4, 5])` returns `[[0], 8]` instead of `[6, 8]`. The nested vector receives scalar arguments, reads missing elements, and returns an array that is stored as a single axis. Adding a quaternion routes through the wide implementation, which also treats the one-element member as scalar and gives it a scalar rest and scalar operands.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vecwide.ts, src/engine/fold/vec/members.ts, src/engine/fold/vec/axes.ts, src/engine/fold/roles/rolefold.ts
- size: design
- cause: conflating value shape with axis count
- confidence: sure

## A nested rest-less vector loses its declared width
- where: src/engine/fold/vec/vec.ts:71 (vecOf)
- scenario: `vec([vec(2, last<number>()), sum()]).merge([1, 2, 3], [4, 5, 6])` should lay out three axes and return `[4, 5, 9]`. The inner vector has no rest and records no width, so the outer vector allocates two axes and feeds scalar values to the inner vector. A rest-less vector made with the list overload also loses its width when nested.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/vecwide.ts
- size: function
- cause: missing width metadata when rest is absent
- confidence: sure

## All-ones axis weights can rotate the heading of a mixed-vector role by 120°
- where: src/engine/fold/vec/axes.ts:55 (turnOf)
- scenario: With lanes off, cue three full-weight voices in one role writing `vec([mul(), angle()])` with headings 0°, 170°, and 200° in that order. The heading is about 123.33° by sequential interpolation. Adding `axes: { v: [1, 1] }` to one of the voices leaves every effective weight the same but changes the heading to about −116.67° by switching to the circular role fold. A scalar angle uses the circular fold automatically.
- evidence: read
- severity: medium
- fix: src/engine/fold/roles/rolefold.ts, src/engine/lanes/qualify.ts, src/engine/lanes/pull/gather.ts
- size: design
- cause: role routing only checks numeric turn metadata, which mixed-op vectors lack
- confidence: sure

## Motion takes the long way around angles inside nested vectors
- where: src/engine/fold/vec/members.ts:126 (memberTurns)
- scenario: Spring the first axis of `vec([vec(2, angle()), sum()])` from 350° to 10°, holding the other axes steady. The spring gets no turn metadata and heads toward 10° across 180°. The same angle at the top level heads 20° toward 370°.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: turn metadata stops at the immediate member
- confidence: sure

## Velocity handover misses quaternions inside nested vectors
- where: src/engine/fold/vec/members.ts:114 (rotationsOf)
- scenario: Replace a running spring on `vec([sum(), vec([sum(), quat()])])` with a spring whose quaternion starts at a different rotation. The inner quaternion's offset is absent from `rotationsOf`, so handover treats its old four-component derivative as ordinary linear velocity. It should carry the angular velocity and convert it to a tangent derivative at the new starting quaternion.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rotation metadata stops at the immediate member
- confidence: sure

## Rest detection compares nested angles and quaternions as plain numbers
- where: src/engine/fold/vec/members.ts:83 (restsIn)
- scenario: `vec([sum(), vec([angle(), quat()])])` at `[0, 360, 0, 0, 0, -1]` is at rest. The angle differs from rest by a full turn and the quaternion is the negated identity. Rest detection returns false because it compares the entire inner vector component by component.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rest comparison skips member arithmetic inside nested vectors
- confidence: sure

## Axis weighting throws on a vector with both an empty and a wide member
- where: src/engine/fold/vec/members.ts:27 (isWide)
- scenario: A voice writes `vec([vec(0, sum()), vec(2, sum())])` with axis weights `[0.5, 0.5]`. The two members span two axes in total, so `isWide` returns false. The scalar path in `foldAxesApart` receives undefined from `axisAt` and throws when reading its scale. The two-axis member should fold whole at half weight.
- evidence: read
- severity: low
- fix:
- size: line
- cause: testing total width against member count
- confidence: sure

## A vector drops the receiver of a custom scale method
- where: src/engine/fold/vec/vec.ts:36 (vecOf)
- scenario: Define a custom numeric channel with rest 1 and `scale(v, w) { return this.rest + (v - this.rest) * w; }`. The channel works directly in a mix and inside `vec([channel, channel])`. Folding through `vec(2, channel)` calls the extracted scale without its receiver and throws. Axis-weighted folds extract the method the same way, so even the list overload throws when axis weights are supplied.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts
- size: function
- cause: calling an unbound method
- confidence: sure

## A mixed-space motion measures length separately for each linear stretch
- where: src/engine/fold/vec/memberspace.ts:60 (spaceOfMembers)
- scenario: Spring `vec([sum(), quat(), sum()])` with `settleBy: 'length'`, settle 0.1, zero velocity, an identity quaternion already at its target, and each scalar 0.08 from its target. Each scalar stretch measures length 0.08 and can snap immediately even though their combined distance is about 0.113. Placing both scalar members side by side makes them one stretch and avoids the premature snap.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: length threshold is applied per contiguous stretch
- confidence: sure

## Vector padding turns a compact ink contribution into zero coverage
- where: src/engine/fold/vec/vecwide.ts:36 (cut)
- scenario: For `vec([sum(), ink()])`, fold `[2, ...oklab(0xff0000)]` into rest. The trailing ink member reads five numbers because the vector pads its four-number contribution with a zero. Ink interprets the fifth number as coverage and reads the original coverage as chroma. A standalone ink fold on the same four color numbers computes chroma and preserves coverage 1. Axis-weighted and role folds also pad the member before handing it to ink.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/axes.ts, src/engine/fold/roles/rolefold.ts
- size: design
- cause: rest padding changes the encoding of variable-length member contributions
- confidence: sure

## Reentering a wide vector can overwrite a custom member's operands
- where: src/engine/fold/vec/vecwide.ts:99 (lerpTo)
- scenario: A two-axis custom member's lerp probes a second mix using the same vector channel before reading its operands. If that probe folds a contribution for this member, the nested vector fold overwrites the shared `p.a` and `p.b` arrays. The outer interpolation then uses the nested fold's operands instead of its own. With a scalar sibling and a first operand of `[2, 4]`, a nested fold from rest can overwrite it with `[0, 0]` before the interpolation even begins.
- evidence: read
- severity: low
- fix:
- size: design
- cause: reentrant custom callbacks share reusable operand arrays
- confidence: sure

## Files read

src/engine/fold/vec/axes.ts
src/engine/fold/vec/members.ts
src/engine/fold/vec/memberspace.ts
src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 11 findings, files read: 5 -->
