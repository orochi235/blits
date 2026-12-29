## Timing can return stretches whose end precedes their start
- where: src/engine/marks/timing.ts:303 (work)
- scenario: Cue a 150 ms voice at 0 under taped history, sync at 0, 100 and 200, set the mix rate to -1, then sync at 300. The mix is back at 100. The start at mix time 0 maps to host time 200 by the moved offset, and the end at mix time 150 maps to its original host time 150. Timing independently stamps those endpoints and gives `plays` and `shows` as `{ from: 200, to: 150 }`. The same conversion affects explicit subject stretches. A stretch must run from the first host time to the last.
- evidence: read
- severity: medium
- fix: src/engine/marks/stamp.ts
- size: design
- cause: mix-time endpoint order assumed to hold after stamping
- confidence: sure

## Timing uses the current mix rate for a voice opening after a mix ramp
- where: src/engine/marks/timing.ts:104 (work)
- scenario: Keep a mix active, sync at host time 0, ramp the mix rate from 1 to 2 over 100 ms, and cue a 100 ms voice for host time 200. Ask for timing immediately. The voice opens after the ramp, when its effective rate is 2 and the pass lasts 50 host ms. The calculation selects the voice clock at its opening but takes the mix's rate and ramp status from the current frame, returning rate 1 and an undefined pass.
- evidence: read
- severity: medium
- fix: src/engine/marks/course.ts
- size: function
- cause: voice and mix rates sampled at different times
- confidence: sure

## Leaving reverse playback moves an already-passed announcement on the debugger plot
- where: src/engine/marks/within.ts:39 (marksWithin)
- scenario: On a taped mix at rate 1, announce a mark for host time 1200 before syncing to 1000. Run at -1 and sync at 1300. The debugger plots the mark at mix time 800, where the drive was at host time 1200. With no recorded calls ahead, set rate to 1 and sync again. Once the drive ends, the ordinary pace holds mix time 700 across the host interval containing 1200, so the same announcement moves to mix time 700 despite having already passed at 800.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: design
- cause: completed drive's announcement readings are discarded
- confidence: sure

## Files read

src/engine/marks/listed.ts
src/engine/marks/stamp.ts
src/engine/marks/timing.ts
src/engine/marks/within.ts

<!-- done: 3 findings, files read: 4 -->
