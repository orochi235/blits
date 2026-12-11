## Length-settled undamped springs skip their first landing window
- where: src/values/motion/laws/solve.ts:103 (solveSpring)
- scenario: Solve `{ from: [0], to: [0], velocity: [1.4142135], stiffness: 1, damping: 0, settle: 1, settleBy: 'length' }`. At `250 * Math.PI` ms, displacement and speed are both about 0.99999996. The first settling window is centered there and is much narrower than a millisecond. The scan tests 785 and 786 ms on either side and misses it, so a sample at that time does not report the spring landed. The same one-axis run with the default axis threshold uses the analytic phase and lands in that window, as both threshold modes should.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/landing-bound.ts
- size: function
- cause: undamped length settle falls back to millisecond point sampling
- confidence: sure

## A reflecting glide never reports landing when coincident bounds stop it exactly
- where: src/values/motion/laws/closed.ts:407 (closed)
- scenario: Cue a glide with `from: 50, velocity: 100, ms: 1000, bounds: [50, 50], edge: { reflect: 0.5 }, settle: 0`. It hits the coincident walls at release and `reflected` returns 50 and zero velocity for every subsequent sample. The voice nevertheless never reports landed, since the exact-stop exception only covers BOUND. An actual hard stop should report landing even with the exact curve requested.
- evidence: read
- severity: low
- size: function
- cause: reflected hard-stop state is discarded before the landing check
- confidence: sure

## Adding unused bounds changes the landing status of an exact stationary glide
- where: src/values/motion/laws/closed.ts:407 (closed)
- scenario: Cue and probe two glides with `from: 50, velocity: 0, settle: 0`, one unbounded and one with `bounds: [0, 100]`. Both evaluate the same stationary coast via `solveGlide` and neither hits an edge. The bounded glide reports landed while the unbounded one does not. The documented in-bounds coast equivalence should include landing status.
- evidence: read
- severity: low
- size: function
- cause: hard-stop exception applies to every BOUND trajectory
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/spaces.ts

<!-- done: 3 findings, files read: 4 -->
