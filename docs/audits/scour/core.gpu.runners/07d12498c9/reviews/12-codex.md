## A backward square wave can freeze on the wrong plateau
- where: src/gpu/runners/wave.ts:27 (runnerFor)
- scenario: Cue a square wave with cycles -1.07, phase 0.07, depth 1 on a scalar sum channel and freeze after one pass. At phase 1 the CPU reaches cycle position -1 and returns +1. The GPU takes the fractional part of the packed cycle product first and adds the packed start, landing at 0.9999999403953552 and returning -1. Just before the end the CPU is already at +1, and after the end the frozen CPU stays at +1, so the one-f32-step timing allowance cannot account for the persistent wrong plateau.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fractional reduction rounds away endpoint cancellation
- confidence: sure

## A delayed keyframe track distorts a short transition at the end of a long cue
- where: src/gpu/runners/keys.ts:11 (blits_keys_shift)
- scenario: Use a 60,000 ms keys patch with a scalar sum channel keyed from 0 to 100, and delay that channel by 59,999.9 ms via delayBy so it moves in the last 100 ms. At 59,999.9125 ms the CPU is one eighth through that transition and reads 12.5. The GPU subtracts a packed delay of 59,999.8984375 from the reconstructed f32 time and reads about 15.38, or 15.49 if the multiply and subtraction are fused. Even the CPU samples one f32 timestamp step either way differ from those results.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys-pack.ts
- size: design
- cause: subtracting separately rounded times to recover a short track phase
- confidence: sure

## A motion held at an odd half-turn can fade toward the wrong side
- where: src/gpu/runners/motion.ts:54 (motionPack)
- scenario: Cue a tween from 3 * Math.PI to 3 * Math.PI on angle({ turn: 2 * Math.PI }) at weight 0.5. The CPU folds the stationary angle as -Math.PI and contributes -Math.PI / 2. The GPU runner accepts angle motions and reads the release and goal from the f32 subject row. The packed value 9.42477798461914 falls below one and a half packed turns, so the GPU folds it as about +3.1415925 and contributes about +Math.PI / 2. The pose is half a turn off throughout the hold.
- evidence: read
- severity: medium
- fix: src/gpu/run-row.ts, src/gpu/mirror.ts
- size: design
- cause: packing an unwrapped motion value loses its side of the angle fold cut
- confidence: sure

## Files read

src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 3 findings, files read: 4 -->
