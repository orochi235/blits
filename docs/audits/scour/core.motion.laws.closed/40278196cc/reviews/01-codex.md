## A narrow settling window can make a spring appear to run forever
- where: src/values/motion/laws/solve.ts:136 (landing)
- scenario: Solve an undamped spring with mass 1, stiffness (1000 × π)², from [0] to [0], velocity [1000 × π], and settle 1. Its displacement has amplitude 1 and its speed is near zero at 0.5 ms, 1.5 ms, and so on, so it can land. Every integer millisecond sample instead sees speed near 3142. The run reports Infinity and never latches the first qualifying state.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: fixed steps skip transient joint tolerance windows
- confidence: sure

## A slowly settling spring can exhaust the search and report Infinity
- where: src/values/motion/laws/solve.ts:138 (landing)
- scenario: Solve from [2] to [0] with stiffness 1, damping 1000, mass 1 and settle 1. The slow root is approximately -0.001 per second and the position falls to 1 at about 693 seconds. The energy bound initially advances by at most 1 ms because it uses the fast dissipation rate set by damping, and it weakens as energy falls. The 100,000-step limit expires near 100 seconds and permanently reports Infinity for a run that settles.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: exhausted search is treated as proof of no landing
- confidence: sure

## An exact trajectory with no finite landing reports landed at Infinity
- where: src/values/motion/laws/solve.ts:86 (solveSpring)
- scenario: For a drift with stiffness and damping 0 and velocity [10], landsIn(0) returns Infinity. Calling at(Infinity, value, velocity) then returns true and writes the release position and zero velocity, while landsIn(Infinity) returns NaN. The never-lands sentinel should not trigger the landing branch.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the no-landing sentinel doubles as a time threshold
- confidence: sure

## The spring frequency can overflow before taking a representable square root
- where: src/values/motion/laws/laws.ts:39 (springLaw)
- scenario: With stiffness 1e200, mass 1e-120, and damping 0, all options are finite and the natural frequency is 1e160. Dividing before taking the square root gives Infinity, so the solver evaluates sin and cos of an infinite phase even at small positive times when the true phase is finite.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unscaled stiffness-to-mass ratio
- confidence: sure

## Heavy damping can produce a zero slow root and infinite fast root when both roots are representable
- where: src/values/motion/laws/laws.ts:50 (springLaw)
- scenario: With stiffness 1e-40, mass 1e-20, and damping 1e282, the roots are approximately -1e-322 and -1e302. The damping ratio overflows before the roots are calculated, producing negative zero and -Infinity. The fast root then makes solveOver compute NaN from its coefficient formula.
- evidence: read
- severity: low
- fix:
- size: function
- cause: roots formed through an overflowing dimensionless ratio
- confidence: sure

## A fully elastic glide stops after 256 bounces with speed left
- where: src/values/motion/laws/closed.ts:272 (reflected)
- scenario: Glide from 0 at 1000 units/s in bounds [0, 1] with ms 325 and edge { reflect: 1 }. Friction allows 325 units of travel. At the 256th bounce the glide has about 212 units/s left, but the solver stops it there and uses that wall as the rest point. It should keep reflecting and ultimately approach the opposite wall.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the bounce iteration cap discards residual travel
- confidence: sure

## A bounded glide that approaches an edge from outside can skip spring-back entirely
- where: src/values/motion/laws/closed.ts:210 (solveBound)
- scenario: Release from -1 at +1 unit/s with ms 1000 and bounds [0, 10]. The unbounded rest is exactly 0 and the coast never gets inside. Both 'spring' and 'stop' take the unbounded coast branch, while a reflecting glide under the same conditions springs back immediately. The edge contract says a release outside springs back unless it coasts inside.
- evidence: read
- severity: low
- fix:
- size: function
- cause: rest equality hides the outside release
- confidence: sure

## The undamped axis check overlooks motions whose axes never settle together
- where: src/values/motion/laws/closed.ts:493 (everStill)
- scenario: Cue an undamped spring with stiffness and mass 1, settle 1, target [0, 0], start [1.3, 1.3 / √2], and velocity [0, -1.3 / √2]. Each axis can satisfy both tolerances in isolation, but their phases differ by 45 degrees and their settling windows have no overlap. The handle's landsIn gives 0 even though the unchanged motion cannot land. solveSpring also spends all 100,000 samples before returning Infinity.
- evidence: read
- severity: low
- fix:
- size: function
- cause: individual energy checks omit simultaneous phase constraints
- confidence: sure

## A finite coast landing time becomes Infinity when the speed-to-tolerance ratio overflows
- where: src/values/motion/laws/closed.ts:458 (landsAfter)
- scenario: Solve a speed-settled coast with stiffness 0, damping and mass 1, initial velocity [10], and settle 1e-309. The speed falls below that tolerance after roughly 714 seconds, while top / settle overflows before Math.log and makes the public run report Infinity permanently.
- evidence: read
- severity: low
- fix:
- size: line
- cause: ratio formed before taking its logarithm
- confidence: sure

## Reconstructing a coast from its rest can erase its release position
- where: src/values/motion/laws/solve.ts:94 (solveSpring)
- scenario: Solve a coast from [1] moving at [1e16] with stiffness 0 and mass and damping 1. The computed world rest rounds to 1e16. At time 0 the run adds -1e16 to that rest and outputs 0. The input position 1 is representable and is what at(0) should return.
- evidence: read
- severity: low
- fix:
- size: function
- cause: reconstructing the start from a rounded rest and a large displacement
- confidence: sure

## A vector's averaging ink member loses its hue motion
- where: src/values/motion/laws/spaces.ts:111 (spaceOf)
- scenario: Cue a linear tween on vec([sum(), ink()]) from the five-number ink representation of an opaque OKLCH color to its equal-chroma opposite hue. The ink member has five stored axes. spaceOf supplies the four-axis HUE space and spaceOfMembers drops it, so the tween interpolates raw OKLab numbers through gray. The vec contract says motion uses the member's own space, and ink promises hue travel for motions.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/memberspace.ts, src/values/color/lch.ts
- size: function
- cause: a stored-width mismatch drops the member's motion space
- confidence: sure

## Length settling on vectors with custom spaces uses independent tolerances
- where: src/values/motion/laws/spaces.ts:111 (spaceOf)
- scenario: Cue a spring on vec([sum(), quat()]) with settleBy 'length', settle 0.1, zero initial velocity, a scalar 0.08 from goal and a quaternion 0.08 radians from goal. The resolved composite passes the whole tolerance to each member. Both parts snap on the first sample even though the combined Euclidean displacement in their solve coordinates is about 0.113, above the documented length tolerance.
- evidence: read
- severity: medium
- fix: src/engine/fold/vec/memberspace.ts, src/values/geometry/sphere.ts
- size: design
- cause: the composite checks separate lengths instead of the full length
- confidence: sure

## Squared energy can turn a finite spring landing bound into Infinity
- where: src/values/motion/laws/closed.ts:471 (landsAfter)
- scenario: Solve a critically damped spring from [1e155] to [0] with zero initial velocity, stiffness and mass 1, damping 2, and settle 1. The critical form remains finite and decays to the tolerance in a few hundred seconds, but squaring the start distance overflows. The landing search sees the resulting infinite bound and returns Infinity without advancing.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unscaled energy accumulation before taking a logarithm
- confidence: sure

## A zero-stiffness spring can lose its initial velocity when its time constant underflows
- where: src/values/motion/laws/laws.ts:44 (springLaw)
- scenario: Solve from [0] with velocity [1], stiffness 0, mass 1e-200 and damping 1e200, using the default reach settle. The positive time constant rounds to zero. At release the velocity should still be 1, but prepare computes exp(-0 / 0), and closed treats the resulting NaN distance and speed as settled. The public run reports it has already stopped at time 0.
- evidence: read
- severity: low
- fix: src/values/motion/laws/closed.ts
- size: function
- cause: underflowed time constant makes the release sample undefined
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/spaces.ts

<!-- done: 14 findings, files read: 4 -->
