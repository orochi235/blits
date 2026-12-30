## An affine drift can report rest before it starts moving again
- where: src/values/geometry/parts.ts:195 (solveParts)
- scenario: Cue an affine spring from and to matrix({scaleX: 100}) with stiffness: 0, damping: 0, settle: 0.05 and velocity [0, 4, 0, 0, 0, 0]. Release keeps the raw rate of 4. In parts it becomes a rotation and shear rate of 0.04 each, so the solver initially reports rest and zeros the velocity. After 1.25 seconds the rotation and shear displacement grow past 0.05 and the stretch samples as moving. The release must make one settle decision for the entire drift.
- evidence: read
- severity: medium
- fix: src/values/geometry/affine.ts
- size: function
- cause: drift release checks matrix rates while the rest test checks parts rates and displacement
- confidence: sure

## Same-handed shear changes bypass the documented nearest-form rule
- where: src/values/geometry/parts.ts:139 (nearer)
- scenario: Tween or spring from matrix({skew: Math.atan(2)}) to matrix({skew: Math.atan(-2)}) with unit scales. Keeping the start form costs 4 in shear and flipping costs 4 in scales. Increase the shear amounts to 3 and -3 and flipping still costs 4, while keeping costs 6. The documented summed-distance rule selects the flipped form in the latter case, but the same-hand check keeps the original form regardless of the distance.
- evidence: read
- severity: low
- size: line
- cause: same-handed transforms skip the summed-distance comparison
- confidence: sure

## An affine spring invents a turn when growing from zero with only y-axis velocity
- where: src/values/geometry/parts.ts:200 (solveParts)
- scenario: Start an affine spring at matrix({scale: 0}) toward matrix({rotate: Math.PI / 2}), with velocity [0, 0, -1, 0, 0, 0]. Its moving y axis already points along the target y axis, and its x-axis velocity is zero. The collapsed start can preserve the supplied matrix velocity in the target's orientation. Instead it takes angle 0 from the zero entries and rotates toward a quarter turn as it grows, so the emerging x axis starts near horizontal instead of vertical.
- evidence: read
- severity: medium
- size: function
- cause: any nonzero linear rate blocks borrowing the target angle, even when the x-axis rate leaves that angle free
- confidence: sure

## An affine tween loses its velocity at the backward end boundary
- where: src/values/geometry/parts.ts:254 (closedParts)
- scenario: Play a 1000 ms linear tween from matrix({}) to matrix({x: 100}), probe its subject, seek its live handle to 1000 ms while it is running backward, and read the handle at 1000 ms. The tween solver produces a translation rate of 100 units per second in voice time from the side the clock is entering. The affine wrapper preserves the destination matrix but replaces the rate with zero. A scalar translation tween keeps the incoming rate at the same boundary.
- evidence: read
- severity: medium
- size: line
- cause: destination snap discards the derivative even on a backward tween read at its endpoint
- confidence: sure

## A nested probe can replace the input of a lane role fold
- where: src/values/geometry/turns.ts:248 (turnFrom)
- scenario: On lanes, play a role writing a vector of two affine members. Wrap the first member's fold so it probes another mix whose lane role likewise folds a twelve-number vector, with a different second transform. The outer role passes the shared array other to the vector fold. The nested role overwrites that same array, and when the outer vector fold continues to its second member it folds the nested mix's transform. The outer role should fold its own gathered transform throughout.
- evidence: read
- severity: medium
- size: function
- cause: module-wide role input scratch stays borrowed across a channel callback
- confidence: sure

## Files read

src/values/geometry/affine.ts
src/values/geometry/nearly.ts
src/values/geometry/parts.ts
src/values/geometry/spin.ts
src/values/geometry/turns.ts

<!-- done: 5 findings, files read: 5 -->
