## Length-settled undamped springs skip their first landing window
- where: src/values/motion/laws/solve.ts:189 (landing)
- scenario: Call `solveSpring({from: [1.4142], to: [0], stiffness: 1, damping: 0, settle: 1, settleBy: 'length'})`. Both residuals are below 1 at `1000 * Math.PI / 4` ms, inside a window less than 0.02 ms wide around 785.398 ms. The 1 ms scan sees neither threshold satisfied jointly at 785 or 786 ms, so it misses that first landing and reports the run still in motion at a time when it should already be at rest. Changing only the settle mode to axis takes the analytic route and lands in that first window.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/landing-bound.ts
- size: function
- cause: fixed-step sampling of a continuous settle window
- confidence: sure

## Bounded glides return NaN when sampled at their spring-back limit
- where: src/values/motion/laws/closed.ts:249 (solveBound), src/values/motion/laws/closed.ts:257 (springBack)
- scenario: Cue a glide from 50 with velocity 500, bounds [0, 100] and ms 325, meet its subject, then read it at Infinity. The coast hits 100 and takes the spring branch, which multiplies zero decay by an infinite elapsed-time term and returns NaN for position and velocity. A glide released outside the bounds with no inward speed does the same through springBack, including with reflecting edges. The limit is the edge and zero velocity, as a damped spring sampled at Infinity already returns.
- evidence: read
- severity: low
- fix:
- size: function
- cause: critical spring-back formula has no infinite-time limit case
- confidence: sure

## A zero-width reflecting range stops the subject without reporting it at rest
- where: src/values/motion/laws/closed.ts:407 (closed)
- scenario: Cue a glide from 0 with velocity 500, bounds [0, 0], edge {reflect: 0.5} and settle 0. The reflection walk pins it at 0 with zero velocity from the first evaluation. closed nevertheless reports moving forever because only BOUND can initialize its still flag with zero settle. A hard stop on the same range reports the completed stop.
- evidence: read
- severity: low
- fix:
- size: function
- cause: zero-settle rest detection excludes an actual reflecting stop
- confidence: sure

## A shared cached nested vector can lose joint settling across copies of blits
- where: src/values/motion/laws/spaces.ts:123 (spaces), src/values/motion/laws/spaces.ts:132 (spaceOf)
- scenario: In copy A, cue once on an inner vec containing a quaternion and a scalar, so its composite space is cached. In copy B, cue a length-settled spring on an outer vec containing that inner vec and another scalar. Start at the target quaternion with both scalar displacements 0.08, zero velocity and settle 0.1. B retrieves A's cached space but B's private stretch map cannot flatten it. A's composite solver ignores the outer residual accumulator and settles its own scalar, so the outer spring reports landed at release. The two scalar residuals jointly exceed 0.1 and the same composition used within a single copy stays moving.
- evidence: read
- severity: low
- fix: src/engine/fold/vec/memberspace.ts
- size: line
- cause: composite space cache is shared but its decomposition is copy-local
- confidence: sure

## An exact undamped spring at equilibrium returns NaN at Infinity
- where: src/values/motion/laws/closed.ts:104 (prepare), src/values/motion/laws/closed.ts:144 (solveUnder)
- scenario: Follow the Infinity sampling pattern in test/values/motion/laws/solve.test.ts with `solveSpring({to: [3], damping: 0, settle: 0})`. The start defaults to the target and the speed to zero, so the trajectory is constantly 3 with zero speed. At Infinity the solver multiplies its zero coefficients by the sine and cosine of Infinity and writes NaN for both outputs.
- evidence: read
- severity: low
- fix:
- size: function
- cause: stationary underdamped axis goes through undefined phase evaluation
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/spaces.ts
<!-- done: 5 findings, files read: 4 -->
