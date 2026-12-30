## A linear easing can report a late landing when its visible pass has already settled
- where: src/values/motion/easing/easing.ts:433 (linearCurve)
- scenario: A 1,000 ms tween with `{ linear: [0, [1, 0.5, 1], [0, 1.25]] }` reaches its target at 500 ms and stays there, but landing reports movement until 1,000 ms because the last authored stop is outside the pass. With `{ linear: [[1, 0.25], 1] }`, extrapolation puts the tween at its target from phase 0, but it reports movement through the first 250 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: plateau detection uses the authored stop list without restricting it to the visible pass
- confidence: sure

## A clamped owner clock reports movement while holding its children at the window edge
- where: src/values/motion/easing/remap.ts:149 (childSpeed)
- scenario: Give an owner window `[0, 1000]` and the accepted linear easing `{ linear: [0, [1, 0.5], [1.0000000005, 1]] }`. From 500 ms to 1,000 ms childTime holds at 1,000, yet at 750 ms childSpeed is positive and childStands is false. The engine's owner and mark logic should see a hold over that interval.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: speed measures the raw easing instead of the clamped child clock
- confidence: sure

## A function remap reads velocity from the wrong source time when reversing across a jump
- where: src/values/motion/easing/easing.ts:205 (valueBelow)
- scenario: Remap a patch over `[0, 1000]` with `u => u < 0.5 ? u / 2 : u / 2 + 0.5` and read velocity while moving backward at phase 0.5. The patch's next samples come from phase 0.25 and below, but velocity.ts queries its velocity at phase 0.75 because valueBelow falls back to the exact callback value. A patch whose velocity varies over its pass lends the wrong velocity. The equivalent linear stops use the correct departing side.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: left-limit lookup handles packed discontinuities only
- confidence: sure

## A gentle nearby corner distorts the reported speed of a function easing
- where: src/values/motion/easing/easing.ts:291 (sideSlope)
- scenario: Use an owner remap over `[0, 1000]` with a callback that linearly joins phase/output pairs `[0, 0], [0.5, 0.005], [0.75, 0.0125], [1, 1]`. At owner time 499.975 ms moving forward, the actual child speed is 0.01. The two half-probes see 0.02 and 0.03, which pass the absolute agreement tolerance, and the extrapolation reports 0.015. The equivalent packed linear easing reports 0.01.
- evidence: read
- severity: low
- fix:
- size: function
- cause: absolute slope tolerance accepts a probe across a corner
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/stretches.ts

<!-- done: 4 findings, files read: 4 -->
