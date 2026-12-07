## Ring queries omit a point on the outer boundary at a cell edge
- where: src/values/geometry/grid.ts:215 (Grid.ring)
- scenario: Build a one-axis grid with points at 0 and 1 and a cell size of 1. Call ring with x = -(2 ** -53) and r = 0. The distance from the point at 1 rounds to 1, so the squared-distance test includes it, but x + out rounds below 1 and the search never visits its cell. The ring should visit that cell and let the distance test decide.
- evidence: read
- severity: low
- fix:
- size: function
- cause: ring bounds omit cell-edge tolerance
- confidence: sure

## Grid construction loses all points when finite coordinate spans overflow
- where: src/values/geometry/grid.ts:88 (Grid.build)
- scenario: Plot two points at x = -1e308 and x = 1e308 on the same y with the default cell size, then query exactly at the first point with radius 0. The x span becomes Infinity, the computed cell size becomes Infinity, and cols becomes NaN from Infinity / Infinity. The grid returns zero matches although the first point has squared distance zero.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unchecked overflow in grid dimensions
- confidence: sure

## A tween between small, unmirrored transforms can collapse both axes instead of rotating
- where: src/values/geometry/parts.ts:125 (nearer)
- scenario: Tween linearly from matrix({ scale: 0.1 }) to matrix({ scale: 0.1, rotate: 2 * Math.PI / 3 }). The canonical form costs 2π/3, while the equivalent form with both scales negated costs π/3 + 0.4. The latter wins, so at the midpoint both scales pass through zero. A 120-degree tween between these unmirrored transforms should follow affine().lerp and retain both scale magnitudes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rotation and scale distances select a flipped representation even for same-handed endpoints
- confidence: sure

## A half-turn affine tween rotates opposite to affine lerp
- where: src/values/geometry/parts.ts:120 (nearer)
- scenario: Tween linearly from [1, 0, 0, 1, 0, 0] to [-1, 0, 0, -1, 0, 0]. The standard decomposition wins and the start is kept at angle zero, so the tween rotates toward +π. affine().lerp wraps a +π displacement to -π. At the midpoint the two matrices differ by a half-turn even though the tween is documented to follow lerp for these same-handed transforms.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: shortest-arc tie broken on the negated displacement
- confidence: sure

## Affine motion discards the perpendicular part of release velocity at a collapsed x axis
- where: src/values/geometry/parts.ts:77 (partsRate)
- scenario: Release an affine glide from matrix({ scaleX: 0 }) with matrix velocity [0, 1, 0, 0, 0, 0] and settle set to 0. The y axis sets the decomposed angle to zero, so grow takes only da and the perpendicular db is discarded. The sampled transform stays flat and reports zero velocity, although its b entry was released at 1 per second.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: singular affine basis cannot represent the supplied x-axis derivative
- confidence: sure

## Affine motion divides by an underflowed squared scale
- where: src/values/geometry/parts.ts:72 (partsRate)
- scenario: Start a spring with settle 0 from matrix({ scaleX: 1e-200 }) at zero velocity and aim for identity. Math.hypot gives a positive sx but sx * sx rounds to zero, so the initial angular rate computes 0 / 0 and later samples contain NaN instead of recovering the scale toward 1.
- evidence: read
- severity: low
- fix:
- size: function
- cause: angular rate computed with an unscaled squared denominator
- confidence: sure

## Sampling another affine motion inside an easing callback overwrites the outer tween's endpoints
- where: src/values/geometry/parts.ts:163 (closedParts)
- scenario: Tween affine translation from x = 0 to x = 10 with a custom linear easing that reads a separate affine spring's current value before returning u. Give that spring endpoints x = 100 and x = 200. With a fresh easing sample (for example u = 0.5), the inner spring overwrites P0 and GOAL while the outer tween is evaluating the callback, so the outer tween interpolates toward the inner spring's endpoint and gives x = 150 instead of x = 5.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: module-scoped input scratch spans a user callback
- confidence: sure

## A weighted angle role can reverse its rotation when its members are reordered
- where: src/values/geometry/turns.ts:73 (meanTurn)
- scenario: Fold angles 0 and π in a role with turn 2π and weights 0.5 and 0.25 respectively. In [0, π] order the tiny negative sine residual in the mean leaves the π member's offset rounded to +π, which wraps to -π. In [π, 0] order atan2 approaches -π from above and the first member's offset is just below +π, which stays positive. After the role applies its total weight, the answers are approximately -π/4 and +π/4 instead of one order-independent rotation.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: first-member origin makes antipodal tie sensitive to floating-point rounding
- confidence: sure

## A finite angle can wrap to infinity when its turn is very small
- where: src/values/geometry/turns.ts:7 (shortWay)
- scenario: Scale a value of 1 on angle({ turn: 1e-310 }) at weight 0.5. The turn is finite and positive, but 1 / turn overflows and the scaled contribution becomes -Infinity. The wrapped displacement before scaling should be finite and within half a turn.
- evidence: read
- severity: low
- fix:
- size: line
- cause: rounded quotient overflows before reduction
- confidence: sure

## A nearly flattened affine transform loses its shear when round-tripped through partsOf
- where: src/values/geometry/affine.ts:140 (partsOf)
- scenario: Evaluate matrix(partsOf([1, 0, 1, 1e-20, 0, 0])). The y axis is still linearly independent, but atan(1e20) rounds to π/2 and tan(π/2) * 1e-20 reconstructs an x component of about 0.000163 instead of 1. The documented exception only covers a y axis lying along x.
- evidence: read
- severity: low
- fix:
- size: design
- cause: shear angle saturates before a nonzero y scale is applied
- confidence: sure

## Relative comparison treats finite values and infinity as the same point
- where: src/values/geometry/nearly.ts:3 (nearly)
- scenario: A numeric trace samples a same-time jump from 10 to Infinity, which a number channel can produce. With the trace's positive tolerance, nearly(10, Infinity, tol) compares Infinity <= Infinity. The trace overwrites the pre-jump point instead of recording the discontinuity.
- evidence: read
- severity: low
- fix:
- size: line
- cause: infinite relative tolerance covers an infinite difference
- confidence: sure

## A large finite bound admits points outside its radius
- where: src/values/geometry/grid.ts:191 (Grid.query)
- scenario: Plot one point at x = 1e180, y = 0, using cell size 1e181, and query a ball at the origin with radius 1e170. The point's cell overlaps the query, and both its squared distance and the squared radius overflow to Infinity. The comparison accepts the point even though it is ten billion radii away.
- evidence: read
- severity: low
- fix: src/engine/history/seek/places.ts, src/engine/mix/signals/around.ts, src/engine/mix/signals/bound.ts
- size: design
- cause: squared distances and radii saturate before comparison
- confidence: sure

## Files read

src/values/geometry/affine.ts
src/values/geometry/grid.ts
src/values/geometry/nearly.ts
src/values/geometry/parts.ts
src/values/geometry/spin.ts
src/values/geometry/turns.ts

<!-- done: 11 findings, files read: 6 -->
