## A function-patch handle read can throw before the subject's first frame
- where: src/values/motion/easing/velocity.ts:95 (fnRead)
- scenario: Cue the stateful `counted` patch from the velocity tests and call its handle's `read(a, 0)` before probing `a`. Explicit time bypasses `frameOf`, so `at` gets undefined state and throws on `s.state.n`. The handle contract says the read returns undefined before the voice meets the subject.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: explicit reads bypass subject readiness
- confidence: sure

## A discontinuous linear tween reports a large velocity while holding its value
- where: src/values/motion/easing/tweened.ts:55 (eased)
- scenario: Tween from 0 to 1 over 1000 ms with `{ linear: [0, [0, 0.5], [1, 0.5], 1] }`. A handle read at 499.95 ms returns position 0 and velocity about 5000 units/s. The tween is stationary until 500 ms, so its velocity at that read should be zero. A replacement using that reading inherits the spike.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: centered difference crosses a duplicate-stop jump
- confidence: sure

## A discontinuous linear remap lends velocity while its source clock is stationary
- where: src/values/motion/easing/velocity.ts:133 (remapSlope)
- scenario: Play a 1000 ms function patch with `x = setting.elapsed` and `velocity: () => ({ x: 1000 })` through `{ curve: { linear: [0, [0, 0.5], [1, 0.5], 1] } }`. At 499.9995 ms its source clock is still holding at 0. The derivative probe crosses the jump and the handle supplies about 500 million units/s to a replacement instead of zero.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: centered difference crosses a duplicate-stop jump
- confidence: sure

## A stepped owner reports a running child clock on the approach to a jump
- where: src/values/motion/easing/remap.ts:119 (childSpeed)
- scenario: Use an owner with window [0, 1000] and `curve: { steps: 2 }`. At owner time 499.95 ms its children still read 0, but the clock speed is reported as 2500 source ms per owner ms. A keyframe retarget under that owner can turn two moving poses into an inherited starting slope, which the retarget path is meant to skip while its clock is stopped.
- evidence: read
- severity: low
- fix:
- size: function
- cause: centered difference crosses a step
- confidence: sure

## A second wave made from edited options keeps the first wave's depth
- where: src/values/motion/easing/wave.ts:63 (planOf)
- scenario: Build a square wave from `const opts = { shape: 'square' as const, depth: { x: 2 } }`, set `opts.depth.x = 5`, and call `wave(1000, opts)` again. The second patch reports depth 5 in its public options and still plays depth 2. Its construction should use the supplied depth 5.
- evidence: read
- severity: low
- fix:
- size: design
- cause: global identity cache for mutable wave options
- confidence: sure

## An easing object can silently select a different easing than its steps describe
- where: src/values/motion/easing/easing.ts:246 (curve)
- scenario: A caller can write `const e: Easing = { steps: 4, jump: 'start', linear: [0, 1] }`. The fields pass the union's excess-property check, but `curve(e)(0)` returns 0 and the steps settings are ignored. The type should require the caller to select one form so a merged preset cannot silently lose its easing settings.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: design
- cause: easing object variants are structurally overlapping
- confidence: sure

## A velocity query reports motion before the subject's first frame
- where: src/values/motion/easing/velocity.ts:36 (readOf)
- scenario: Sync a fresh mix to 0, cue a spring with initial velocity 400 tagged `k` and aimed at `a`, then call `mix.velocity(a, { tag: 'k' })` before probing `a`. The unframed branch initializes a motion slot and returns 400. The velocity query's contract excludes voices without a first frame. The same-moment replacement handoff deliberately needs that initial velocity and shares the branch.
- evidence: read
- severity: low
- fix: src/engine/voice/replaces.ts, src/engine/mix/mixer.ts
- size: function
- cause: replacement-only fallback used by public reads
- confidence: sure

## Named CSS easings bypass the exact starting slope used by identical Bézier objects
- where: src/values/motion/easing/easing.ts:87 (named)
- scenario: Retarget keyframes with `'ease-out'` and with `{ bezier: [0, 0, 0.58, 1] }`. Both evaluate the same curve, but the named easing gives the retarget's bend the secant from phase 0 to 0.000001, while the object gives it the exact starting slope 1 / 0.58. The named retarget starts at a different speed even though the easing and incoming velocity are the same.
- evidence: read
- severity: low
- fix:
- size: function
- cause: named beziers omit start-slope metadata
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 8 findings, files read: 5 -->
