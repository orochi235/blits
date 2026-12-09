## A keep-state owner seek skips the final step of a backward child
- where: src/engine/time/origin.ts:98 (keptEnd)
- scenario: Under a plain owner at rate 1, cue a 100 ms counted patch at local 0 with `rate: -1`, `seek: 150`, and `freeze: 'after'`. Probe at 100, when the child's elapsed is 50. Sync to 150 without probing, then seek the owner to 25 with `state: 'keep'`. The child jumps to elapsed 125 and should take its final 50 ms step to the seek. `keptEnd` maps the child's end via `timeWith` to local 0 instead of local 50. The owner never jumped across local 0, and `endOrigin` finds no continuous return to the end after the probe, so that final step is lost.
- evidence: read
- severity: medium
- size: function
- cause: keep-state crossing inversion assumes forward child and owner clocks
- confidence: sure

## A nested owner's fade can be complete when it first starts
- where: src/engine/time/origin.ts:377 (startedAt)
- scenario: At mix time 0 cue an outer owner at `seek: 100, rate: -1`. Cue an inner owner at outer time 100 with a linear 100 ms fade-in, and give it a child that stays live. The inner owner waits because it is exactly at its start on a backward clock. Sync to 50 and turn the outer owner forward. The inner owner starts at mix time 100, but its fade origin is taken from the initial backward clock at mix time 0. At 125 the inner owner weighs the child at 1 instead of 0.25.
- evidence: read
- severity: medium
- size: function
- cause: fade origin accepts a backward departure that failed the start condition
- confidence: sure

## A frozen child steps to an end crossing from a discarded rate change
- where: src/engine/time/origin.ts:220 (endOrigin)
- scenario: Cue a 100 ms counted child with `freeze: 'after'` under a rate-1 owner. Set the child's rate to 2 at owner time 50 and to 1 at owner time 90. At mix time 100 reverse the owner, then at mix time 160, when the owner reads 40 again, set the child's rate to 3, turn the owner forward, and probe. Probe again at mix time 205. The child crossed its end on the new branch at owner time 60 (mix time 180), but the unfiltered past-clock walk also projects the discarded rate-2 clock's crossing at owner time 75 onto the new branch. It steps to mix time 195, adding 15 ms beyond the actual end.
- evidence: read
- severity: medium
- size: function
- cause: forward crossing search projects discarded child segments onto later owner visits
- confidence: sure

## Clock compaction changes a late subject's stagger origin
- where: src/engine/time/origin.ts:200 (origin)
- scenario: Start a long counted child with `stagger: () => 100` under an owner at mix time 0. Sync every ms and set the owner's rate to 2 at odd times and 1 at even times through 257. First probe a subject after those writes. The owner really read 100 at mix time 67. After compaction, the first retained clock starts at mix time 128 reading 192 at rate 1. The origin walk accepts that segment's extrapolated crossing at mix time 36 and adds 31 ms to the new subject's state. The schema promises a late first probe catches up from when the delay ran out on the clock as it ran then.
- evidence: read
- severity: medium
- size: design
- cause: compaction discards the actual crossing and origin accepts an extrapolation from a later segment
- confidence: sure

## A past anchor through a nested owner reads a rate written on a later visit
- where: src/engine/time/origin.ts:295 (clockAt)
- scenario: Under an outer owner starting at 0, start an inner owner at local 0 and keep it alive with an indefinite child. Change the inner rate from 1 to 2 at mix time 50. Reverse the outer owner at 100. At mix time 160, when the outer clock reads 40 again, set the inner rate to 3. Cue a child of the inner owner anchored to the start of an independent scored voice at mix time 80, using an explicit score. The past-mark resolver correctly reads 80 on the outer clock, then `clockAt` selects the inner owner's new rate-3 clock because 80 is above its local anchor 40. It places the child at inner time 160 instead of 110, the time the rate-2 clock actually read at mix time 80.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts, src/engine/time/span-clock.ts
- size: design
- cause: historical clock selection uses local positions without distinguishing visits on the mix clock
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 5 findings, files read: 3 -->
