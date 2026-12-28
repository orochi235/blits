## A short keyed track at the end of a long patch can stay frozen until completion
- where: src/gpu/runners/keys-pack.ts:100 (keysPack)
- scenario: Run a 60,000.0019 ms keys patch with a scalar track from 0 to 100 and `delayBy` returning 59,999.9981 ms for that track, then seek to 60,000 ms. The CPU is halfway through the track and reads about 50. The packed duration and delay both round to 60,000, while the playback phase rounds to the f32 just below 1. The GPU treats the track as having no time to travel and reads 0.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys.ts
- size: function
- cause: rounding erases the difference between duration and delay
- confidence: sure

## A square wave can jump several f32 phase steps early when its start sits near the cut
- where: src/gpu/runners/wave.ts:27 (runnerFor)
- scenario: Use a 10,000 ms square wave with `phase: 0.49`, `cycles: 0.02`, and depth 1, and sample at 4,999.995 ms. The CPU cycle position is about 0.49999999 and reads +1, including at one f32 playback phase step on either side. The GPU packs the start as about 0.4900000095, which passes the start-side check, and rounds the sum of that start and the cycle advance to 0.5, yielding −1. This exceeds the one-step jump allowance in the ruled case.
- evidence: read
- severity: low
- fix:
- size: function
- cause: rounding the start and the final phase sum shifts the cut
- confidence: sure

## Files read

src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 2 findings, files read: 4 -->
