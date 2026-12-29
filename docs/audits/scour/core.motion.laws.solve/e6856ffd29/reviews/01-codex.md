## A landed sample can silently omit axes
- where: src/values/motion/laws/solve.ts:117 (solveSpring, returned at method)
- scenario: Create a resting two-axis run with `to: [12, 34]` and sample it into two one-element Float64Arrays, for example when reusing keyframe buffers after the subject gains an axis. The call returns true and writes only the first axis because out-of-range typed-array writes are ignored. It should reject buffers that cannot hold all the axes before writing either output.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unchecked output capacity
- confidence: sure

## The work limit can make a weakly damped spring miss its first settling window
- where: src/values/motion/laws/solve.ts:186 (landing)
- scenario: Solve an elliptical two-axis oscillation with `from: [1, 0]`, `to: [0, 0]`, `velocity: [0, 50]`, `stiffness: 10000`, `damping: 0.000001`, `settle: 0.1`, and `settleBy: 'length'`. The energy bound reaches zero when the displacement envelope is still about 0.13, with even the slowest part of the swing moving at more than 6 units per second. The turn search exhausts its budget long before the envelope reaches about 0.002, where the first narrow speed windows open. The fallback doubles its step on every probe, so it can step over those windows and bisect to a later crossing. Both landsIn and at should use the first qualifying window.
- evidence: read
- severity: low
- fix:
- size: design
- cause: exponentially spaced probes replace a search over nonmonotone intervals
- confidence: likely

## Files read

src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/turns.ts

<!-- done: 2 findings, files read: 3 -->
