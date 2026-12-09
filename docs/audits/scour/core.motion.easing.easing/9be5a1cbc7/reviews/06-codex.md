## An easing with both Bézier and step fields silently discards the step settings
- where: src/values/motion/easing/easing.ts:246 (curve)
- scenario: Compose an easing with `const base = { bezier: [0.25, 0.1, 0.25, 1] } as const; const ease = { ...base, steps: 4, jump: 'end' } as const` and pass it to `curve(ease)`. The declared `Easing` union accepts it, but the Bézier branch silently ignores both step fields. The type should require an unambiguous choice of easing form.
- evidence: read
- severity: low
- fix: src/types/patch.ts
- size: design
- cause: overlapping structural variants with no mutually exclusive fields
- confidence: sure

## A stepped owner reports high child clock speed while its children are stationary
- where: src/values/motion/easing/remap.ts:125 (childSpeed)
- scenario: Give an owner a 1000 ms window and `curve: { steps: 2 }`. At owner time 499.95 ms the child clock is still at 0 and has local speed 0. The centered difference samples past the jump at 500 ms and reports 2500 child ms per owner ms. That speed feeds the owned voice's clock speed in `contribution.ts`, even while both nearby child times are on the same hold.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the derivative stencil crosses a packed step discontinuity
- confidence: sure

## A nested motion read can suppress the outer tween's velocity
- where: src/values/motion/easing/tweened.ts:54 (eased)
- scenario: A custom tween easing reads another tween to shape its curve. On the first outer `read` at a new phase, `left` invokes that easing, the inner motion read finishes and clears the module-wide slope flag, and the outer tween skips its velocity calculation. A second read at that same phase can report a velocity because the position sample is memoized and no inner read runs before the flag check.
- evidence: read
- severity: low
- fix: src/values/motion/motions.ts
- size: function
- cause: a nested read clears the caller's velocity flag
- confidence: sure

## A tween reports a velocity spike next to a held linear easing jump
- where: src/values/motion/easing/tweened.ts:57 (eased)
- scenario: Tween from 0 to 100 over 1000 ms with `{ linear: [0, [0, 0.5], [1, 0.5], 1] }`. A read at 499.95 ms reports a value of 0 and a velocity of about 500000 units per second, although the value is held at 0 there. The finite difference spans the jump encoded by the repeated input.
- evidence: read
- severity: low
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: generic finite differences across a known linear discontinuity
- confidence: sure

## An explicit function-patch read can call a stateful patch with no state
- where: src/values/motion/easing/velocity.ts:79 (fnRead)
- scenario: Cue a function patch with `state: () => ({ n: 0 })` and an `at` that reads `setting.state.n`, then sync and call `handle.read(subject, 50)` before the subject's first probe. The explicit time bypasses the frame lookup, and `at` throws because no subject state has been created. A read without a usable subject state should be undefined.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: explicit time bypasses the subject readiness check
- confidence: sure

## Reading function-patch velocity can mutate the live subject's kept state
- where: src/values/motion/easing/velocity.ts:107 (fnRead)
- scenario: A function patch's `at` uses the documented `setting.keep` pattern to store a mutable per-subject accumulator, and its velocity callback reads the accumulator. After a probe initializes it, call the handle's `read` before the next probe. The read calls `at` with the existing accumulator itself, so an increment survives into live playback. A read should use a private copy, shared between its two callbacks.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: existing keep entries bypass the read-local state
- confidence: sure

## A function patch can overwrite the value its handle read is about to return
- where: src/values/motion/easing/velocity.ts:116 (fnRead)
- scenario: Use one reusable two-element vector for both callbacks of a position patch. Its `at` populates the vector with position and returns it on channel `p`, and its velocity callback repopulates it with velocity and returns it on the same channel. A handle read copies the position only after the velocity callback, so it returns two copies of the velocity. The position should be captured when `at` returns.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the value snapshot follows a second callback that can reuse its storage
- confidence: sure

## A remapped function patch lends a velocity spike just before a held linear easing jump
- where: src/values/motion/easing/velocity.ts:140 (remapSlope)
- scenario: Apply `{ linear: [0, [0, 0.5], [1, 0.5], 1] }` to a 1000 ms voice remap on a ramp with nonzero source velocity. A handle read at 499.9995 ms reports a large velocity despite the remap still holding source time at 0. The corresponding `steps` easing reports zero there.
- evidence: read
- severity: low
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: the discontinuity guard recognizes steps but misses repeated linear inputs
- confidence: sure

## Building a new wave with reused options keeps the earlier wave's depth
- where: src/values/motion/easing/wave.ts:64 (planOf)
- scenario: Build a wave with `const opts = { depth: { x: 2 } }`, change `opts.depth.x` to 5, and call `wave(1000, opts)` again to build another patch. At the sine peak the second patch still returns 2. A new call to the constructor should capture the options passed at that call, while the first patch keeps its original plan.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the wave plan cache keys construction by mutable options identity
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 9 findings, files read: 5 -->
