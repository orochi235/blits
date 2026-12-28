## A wide tween re-runs custom easing to recover a value a probe already read
- where: src/engine/lanes/crowd/sample.ts:157 (runMotion)
- scenario: Warm two wide linear-sum tweens with different custom easing functions. On a busy frame at 50 ms, probe a subject and read 50 from the first tween's 0-to-100 stretch with easing `u => u ** exponent` and exponent 1. Let the second tween's easing displace the first in the easing memo, change exponent to 2, and force a same-time refill with a weight change on a separate voice. The first tween is marked bare, so `move` calls `settle`, which re-runs the first easing and saves 25 as the already-read delta. The same-time read should keep the original 50, as the general path does.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/bare.ts
- size: function
- cause: deferred sample reconstruction calls custom easing again
- confidence: sure

## Filling a wide motion lane advances the signal clock for subjects nobody probed
- where: src/engine/lanes/crowd/sample.ts:99 (runMotion)
- scenario: Cue a wide tween fixed at 100 with weight `(_, { dt }) => Math.min(1, dt / 100)`. Warm the lane by pulling ten subjects together through 32 ms. At 48 ms, probe nine and skip B. The busy fill still calls the signal for B and stamps its record at 48 ms through `signalled`. Probe B at 64 ms. Its signal sees 16 ms and contributes 16, although its previous probe was at 32 ms and the general path gives it 32 ms and contributes 32.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: design
- cause: speculative weight read commits the subject's probe timestamp
- confidence: sure

## A wide tween can throw while probing an unrelated subject
- where: src/engine/lanes/crowd/sample.ts:179 (runMotion)
- scenario: Cue a wide 100 ms tween with A undelayed, B delayed 25 ms, and a custom ease that throws in a narrow interval around progress 0.25. Pull both at 0, 15, 30 and 40 ms so both have numbered runs and the lane is busy. Sync to 50 ms and probe only A. A is at progress 0.5 and can be read successfully on the general path. The lane fill also evaluates B at progress 0.25 and throws from A's probe.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: design
- cause: wide motion fill executes host easing for unrequested subjects
- confidence: sure

## Files read

src/engine/lanes/crowd/rows.ts
src/engine/lanes/crowd/sample.ts

<!-- done: 3 findings, files read: 2 -->
