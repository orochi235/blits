## Small nonzero y scales can lose nearly all their shear in a matrix round trip
- where: src/values/geometry/affine.ts:140 (partsOf)
- scenario: Pass [1, 0, 1, 1e-20, 0, 0] to partsOf and then matrix. The transform is nonsingular, but atan rounds to π/2 and tan(π/2) times 1e-20 rebuilds c as about 0.000163 instead of 1.
- evidence: read
- severity: low
- fix: src/values/geometry/affine.ts
- size: design
- cause: shear amount encoded solely as a skew angle near its singularity
- confidence: sure

## Replotting a shorter list can leave a newly placed subject out of the grid
- where: src/values/geometry/grid.ts:48 (Grid.put)
- scenario: Plot two subjects at x=0 and x=1 with cell size 2, and query to build the grid. Replot one subject at x=0 using an array with room for two and query again. Call place for a new subject and put it at x=1. Its stale home entry still says cell 0, so put neither rebuilds nor records a stray. A ball covering both points finds only the first even though inside finds both.
- evidence: read
- severity: medium
- fix: src/values/geometry/grid.ts
- size: line
- cause: stale home entries beyond the last built subject count
- confidence: sure

## The grid and direct probes disagree when the plotted span overflows
- where: src/values/geometry/grid.ts:88 (Grid.build)
- scenario: Plot two one-axis subjects at -1e308 and 1e308 with default cell size. The span and size become Infinity and the column count becomes NaN. A zero-radius ball centered on the first subject finds nothing in query, while inside accepts that exact subject.
- evidence: read
- severity: low
- fix: src/values/geometry/grid.ts
- size: function
- cause: grid sizing assumes a finite coordinate span
- confidence: sure

## Ring cell bounds omit a subject accepted by the distance test
- where: src/values/geometry/grid.ts:215 (Grid.ring)
- scenario: Plot one one-axis subject at 1e-17 with cell size 0.5. For a ball at -1 with radius 0.5, the outer radius is 1 and the squared distance rounds to 1, so the ring test should accept the subject. The raw upper bound falls just before the grid origin and c1 is -1, so the bound checker misses it.
- evidence: read
- severity: low
- fix: src/values/geometry/grid.ts
- size: line
- cause: ring cell bounds omit the edge allowance used by query
- confidence: sure

## The indexed query can disagree with inside at a rounded ball edge
- where: src/values/geometry/grid.ts:173 (Grid.query)
- scenario: Plot one one-axis subject at 1e-17 with cell size 1e-20. For a ball at -1 with radius 1, the squared distance rounds to 1, so inside accepts the subject. The search's upper coordinate is 0, about 1000 cells before the grid origin. The fixed cell-relative edge allowance cannot recover that subject.
- evidence: read
- severity: low
- fix: src/values/geometry/grid.ts
- size: function
- cause: edge allowance scales with the cell instead of the coordinates used in the distance calculation
- confidence: sure

## A tween can flip both scales between two ordinary rotations
- where: src/values/geometry/parts.ts:129 (nearer)
- scenario: Tween linearly from matrix({ scale: 0.5 }) to matrix({ rotate: Math.PI, scale: 0.5 }). The angular distance π outweighs the scale distance 2, so the solver picks negative start scales and collapses both axes at the midpoint. The documented channel lerp keeps both scales at 0.5 and rotates, and neither endpoint is mirrored.
- evidence: read
- severity: medium
- fix: src/values/geometry/parts.ts
- size: function
- cause: the distance heuristic can select the flipped representation for same-handed endpoints
- confidence: sure

## An exact half-turn tween rotates opposite to affine lerp
- where: src/values/geometry/parts.ts:120 (nearer)
- scenario: Tween linearly from the identity to matrix({ rotate: Math.PI }). With unit scales, the solver keeps the unflipped form, wraps start minus target to -π, and rotates toward +π. affine().lerp wraps target minus start to -π and rotates the other way. At halfway their y coordinates for the transformed x unit vector have opposite signs.
- evidence: read
- severity: medium
- fix: src/values/geometry/parts.ts
- size: line
- cause: the half-turn tie is wrapped in the opposite subtraction order
- confidence: sure

## A flattened affine transform can swallow a supplied velocity
- where: src/values/geometry/parts.ts:77 (partsRate)
- scenario: Start a spring at matrix({ scaleX: 0 }) with settle disabled and matrix velocity [0, 1, 0, 0, 0, 0]. The nonzero y axis selects an angle of 0, and the decomposition projects the x-column velocity onto the horizontal axis. That drops the entire input velocity and composeRate reports zero at release instead of the supplied rate.
- evidence: read
- severity: medium
- fix: src/values/geometry/parts.ts
- size: design
- cause: rank-deficient parts representation cannot express the supplied tangent
- confidence: sure

## An affine tween can pick up another motion's endpoints during easing
- where: src/values/geometry/parts.ts:174 (closedParts)
- scenario: Have an affine tween from x=0 to x=10 use a custom linear easing that reads an in-flight affine spring in another mix from x=100 to x=200. Sampling that spring during the easing overwrites P0 and GOAL before the outer tween interpolates them. The outer midpoint can become x=150 instead of x=5.
- evidence: read
- severity: medium
- fix: src/values/geometry/parts.ts
- size: function
- cause: module-wide scratch arrays remain live across a user callback
- confidence: sure

## A tiny nonzero x scale makes affine motion's angular rate NaN
- where: src/values/geometry/parts.ts:72 (partsRate)
- scenario: Start a spring from matrix({ scaleX: 1e-170 }) with velocity [0, 1e-170, 0, 0, 0, 0] and settle disabled. The scale and velocity are finite and their ratio is 1 radian per second, but the numerator and denominator of the rate formula both underflow to zero. NaN then reaches the sampled matrix and velocity.
- evidence: read
- severity: low
- fix: src/values/geometry/parts.ts
- size: line
- cause: angular rate squares the unnormalized scale
- confidence: sure

## Opposite angles with unequal weights can change direction when role members are reordered
- where: src/values/geometry/turns.ts:85 (meanTurn)
- scenario: Blend 0 and π with weights 1 and 0.5 in a radians angle role. With 0 first, π lands exactly on the unwrap tie and goes negative. With π first, the sine of -π shifts the relative mean slightly above -π, so subtracting the mean puts the π member just below the positive tie. The results are about -π/3 and +π/3 even though only the order changed.
- evidence: read
- severity: medium
- fix: src/values/geometry/turns.ts
- size: function
- cause: first-member reference and rounded sine change which side of the unwrap tie is used
- confidence: likely

## Reducing a large finite angle can drop its fractional turn
- where: src/values/geometry/turns.ts:7 (shortWay)
- scenario: Scale a default degree angle of 1e20 by 0.5. The angle has remainder 280°, so the shortest offset is -80° and the scaled contribution should be -40°. Multiplying the rounded quotient by 360 rounds back to 1e20 and leaves a zero offset.
- evidence: read
- severity: low
- fix: src/values/geometry/turns.ts
- size: line
- cause: multiply-and-subtract reduction loses the remainder when the quotient is large
- confidence: sure

## Carrying velocity treats a transition to infinity as a stationary sample
- where: src/values/geometry/nearly.ts:3 (nearly)
- scenario: Take two probed poses on an unclamped numeric channel, first 1 and then positive infinity, such as when two large finite contributions overflow when added. When slopeFor checks whether the samples stayed put, the relative comparison sees Infinity <= Infinity and skips the channel. Two consecutive samples of the same infinity instead count as movement and produce a NaN slope.
- evidence: read
- severity: low
- fix: src/values/geometry/nearly.ts
- size: line
- cause: relative tolerance arithmetic does not handle nonfinite operands
- confidence: sure

## Files read
src/values/geometry/affine.ts
src/values/geometry/grid.ts
src/values/geometry/nearly.ts
src/values/geometry/parts.ts
src/values/geometry/spin.ts
src/values/geometry/turns.ts

<!-- done: 13 findings, files read: 6 -->
