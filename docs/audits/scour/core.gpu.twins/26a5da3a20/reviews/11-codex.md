## A steep key segment can pass the f32 check and miss its zero crossing
- where: src/gpu/strays.ts:88 (lineStrays)
- scenario: Put numeric key stops of -1000 and 1000 at phases 0.5 and 0.5009765625 on a 1024 ms patch. The endpoints and their adjacent f32 bins pass because the absolute rounding error there is at most about 0.0611 and the allowed error is about 0.101. At elapsed 512.5000152587891 ms the phase rounds to the segment midpoint, where the GPU gives 0 and the CPU gives about 0.0305. The error exceeds the tolerance near zero, so this segment should stay on the CPU.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoint comparison ignores that relative tolerance shrinks toward zero
- confidence: sure

## A doubled input can hide a held angle that flips across the half-turn cut
- where: src/gpu/turns.ts:62 (heldAngleStrays)
- scenario: Ease a 360-degree angle key from 170 to 189.9999999 with `{ linear: [[0.5, 0.25], [0.75, 0.25], [1, 1]] }` (output then input). Before phase 0.25 the doubled first input holds the easing output at 0.5. The CPU angle is just under +180, but the two packed arc offsets are -10 and +10, so the GPU reconstructs -180 for the entire hold. The check skips the leading doubled input and sees no equal-output segment, so it allows a key that should stay on the CPU.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: flat-level scan omits constant tails at doubled inputs
- confidence: sure

## An unreachable linear easing ramp can force a staggered fade onto the CPU
- where: src/gpu/strays.ts:115 (pointsStray)
- scenario: Give a staggered fade-in the easing `{ linear: [[0, 0], [1, 1], [1, 1.5], [2, 1.50000001]] }`. The fade only reads progress from 0 to 1, where this is the identity curve in both precisions. The checker still inspects the ramp above 1.5, sees its inputs merge, and rejects the GPU path even though the fade cannot sample that ramp.
- evidence: read
- severity: low
- fix:
- size: function
- cause: comparison traverses segments outside the easing input range
- confidence: sure

## Twin staging buffers can accumulate while the GPU falls behind
- where: src/gpu/twins.ts:360 (Twins.after)
- scenario: In a development mix over a large registered list, replace a shader cue each frame with a new binding of the same shader, for example to supply the newest pointer position. While the GPU has outstanding maps, each new bound patch has a fresh check and queues another copy of the entire output buffer. Pending status only stops repeat copies for the same check, so sustained updates faster than maps complete can retain arbitrarily many staging buffers and add more work to the backlog.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: per-check throttling has no per-mix staging limit
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/strays.ts
src/gpu/turns.ts
src/gpu/twins.ts

<!-- done: 4 findings, files read: 4 -->
