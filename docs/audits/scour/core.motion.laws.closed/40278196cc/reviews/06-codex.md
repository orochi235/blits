## Reflecting glides stop at the 256th bounce while they still have speed
- where: src/values/motion/laws/closed.ts:291 (reflected)
- scenario: Release from 0 in bounds [0, 1] at 1000 units/s with the default 325 ms time constant, reflect: 1 and settle: 0. Each crossing costs about 3.08 units/s, so the 256th crossing leaves about 212 units/s. The solver zeroes that speed and also uses that wall as the glide's final target. The coast should keep reflecting and finally stop about 325 units of total travel from release.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/closed.ts
- size: function
- cause: fixed bounce cap overrides the coast's remaining travel
- confidence: sure

## The standalone solver skips brief landing windows
- where: src/values/motion/laws/solve.ts:166 (landing)
- scenario: Solve from [0] to [0] with velocity [0.1], damping 0, stiffness (2 * Math.PI / 0.102) ** 2 and settle 0.002. At 25.5 ms the distance is about 0.00162 and speed is zero, so both are within settle. The first such window is about 25.18–25.82 ms and successive windows are 51 ms apart. The search samples only integer milliseconds over that interval and misses the landing, so at(26, value, velocity) still reports motion and landsIn(0) cannot report the first landing.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/solve.ts
- size: function
- cause: minimum search step can skip the entire settle window
- confidence: sure

## An undamped spring with incompatible axis phases searches over 100,000 samples before returning Infinity
- where: src/values/motion/laws/solve.ts:149 (landing)
- scenario: Call landsIn(0) or make the first at(0, value, velocity) call on a run from [0.005, 0] to [0, 0] with velocity [0, 0.05], stiffness 100, damping 0 and settle 0.03. Each axis can settle by itself, so the per-axis energy check gives no exclusion. The two speeds are in quadrature and at least one magnitude is always at least 0.05 / sqrt(2), above settle. The solver samples 100,000 times at 1 ms spacing, then continues until its search reaches numeric overflow, even though these phases rule out joint landing from release.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/solve.ts, src/values/motion/laws/landing-bound.ts
- size: function
- cause: no joint phase exclusion or period limit for undamped searches
- confidence: sure

## Exact damped springs return NaN when sampled at Infinity
- where: src/values/motion/laws/closed.ts:160 (solveCritical)
- scenario: Solve from [1] to [0] with stiffness 1, damping 2 and settle 0, then call at(Infinity, value, velocity), a time the standalone solver also accepts for never-landed drifts. The critical solver evaluates exp(-Infinity) * (1 + Infinity), writing NaN into both outputs. The limiting value and velocity are both zero. The damped underdamped form also writes NaN because it takes the sine and cosine of Infinity before applying the zero decay.
- evidence: read
- severity: low
- fix: src/values/motion/laws/closed.ts
- size: function
- cause: infinite-time terms are evaluated before applying zero decay
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/spaces.ts

<!-- done: 4 findings, files read: 4 -->
