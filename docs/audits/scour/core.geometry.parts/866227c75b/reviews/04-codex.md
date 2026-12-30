## A backward affine tween reports zero velocity at its end
- where: src/values/geometry/parts.ts:254 (closedParts)
- scenario: Read the velocity of a linear affine tween from `matrix({})` to `matrix({ x: 100 })` at the exact end of its 1,000 ms stretch while running backward. The easing solver computes the endpoint slope on that side, but the affine result sets every velocity component to zero. The translation is already moving as playback leaves the endpoint, at 100 units per second of source time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exact-target pose shortcut discards the backward endpoint rate
- confidence: sure

## Retargeting a spring past a flat goal can add a half turn to aligned axes
- where: src/values/geometry/parts.ts:311 (formOfParts)
- scenario: Spring from `matrix({ scaleY: 0.05 })` to `matrix({ scaleX: 0, scaleY: 0.05 })` with stiffness 170, damping 2 and settle 0. At 240 ms, x points left after overshooting and y still points up in matrix coordinates. Retarget to `[-1, 0, 0, 0.05, 0, 0]`, which extends those same axes. The flat exception accepts the target by comparing it to the old goal's opposite decomposition, then hands on the flip as if the goal's decomposition had stayed the same. The new spring turns halfway around instead of extending left with y preserved.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a half-turn equivalence test preserves a form bit without accounting for the target's changed basis
- confidence: sure

## A same-handed shear vetoes the documented nearer affine form
- where: src/values/geometry/parts.ts:142 (nearer)
- scenario: Tween from `matrix({ scale: 0.5, skew: Math.atan(6) })` to `matrix({ scale: 0.5, rotate: Math.PI, skew: -Math.atan(6) })`. The default start form is 6 units away across the shear and scales, while the flipped form is 2 units away and already lines up with the target rotation. The same-hand guard forces the farther form and introduces a half turn despite the documented summed-distance selection.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: same-handed matrices bypass the decomposition distance comparison
- confidence: sure

## A spring growing from zero can turn even with a velocity aligned to its target
- where: src/values/geometry/parts.ts:201 (solveParts)
- scenario: Spring from `matrix({ scale: 0 })` to `[0, 1, -1, 0, 0, 0]` with initial matrix velocity `[0, 0, -1, 0, 0, 0]`. The supplied velocity grows the y axis directly along the target's y axis. With the x axis and its velocity both zero, the solver uses the zero matrix's arbitrary angle and interprets the y velocity as shear. The growing x axis swings toward its target axis instead of holding the target's rotation from the collapsed end.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: any linear-axis velocity disables target orientation for a fully collapsed start
- confidence: sure

## Reordering angle role members can swing the result by 168 degrees
- where: src/values/geometry/turns.ts:93 (meanTurn)
- scenario: Cue four constant heading patches on `angle()` in one role with angle/weight pairs `(0, 0.6)`, `(180, 0.7)`, `(25, 0.1)`, and `(-25, 0.1)`. In that order their mean is about −84 degrees. Putting the 25-degree member before the 180-degree member gives about +84 degrees with the same pairs. The direction sum points to 0 in either order, but rounding in its calculation puts the antipodal member on opposite sides of the tie. A role mean promises the same result in either order.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: order-dependent rounding selects opposite branches at an antipodal tie
- confidence: sure

## Files read

src/values/geometry/affine.ts
src/values/geometry/nearly.ts
src/values/geometry/parts.ts
src/values/geometry/spin.ts
src/values/geometry/turns.ts

<!-- done: 5 findings, files read: 5 -->
