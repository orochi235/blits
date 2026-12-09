## An owned patch can miss its forward end crossing when the owner rewinds over a child rate write
- where: src/engine/time/origin.ts:220 (endOrigin)
- scenario: Cue a 100 ms stateful patch with freeze after, elapsed 350 and rate -1 under an owner running at +1. At mix time 100 set the child rate to -2. Probe at mix time 200, when the child reads 50, then reverse the owner and next probe at 310. On the way back the child crosses elapsed 100 at owner time 175 (mix time 225), then restores its earlier clock at owner time 100. The frozen patch should step 25 ms from the last probe. The crossing search omits the displaced -2 clock, so it falls back to the original end and skips that step.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: end crossing search omits displaced owned clocks
- confidence: sure

## Replaying a child's keep-state seek can freeze its patch at the original seek time
- where: src/engine/time/origin.ts:95 (keptEnd)
- scenario: Under an owner running at +1, cue a 100 ms stateful child with freeze after. At mix time 80 seek the child to 120 with state keep. At 90 reverse the owner, run it back to local time 60 at mix time 120 and probe. Turn the owner forward and probe at mix time 150. The child's seek is taken again at mix time 140, so its state should step 20 ms and freeze. The recorded seek timestamp is still 80. The end lookup rejects that old timestamp and its continuous crossing search cannot find the jump from 80 to 120, so it skips the step.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/time/origin.ts
- size: design
- cause: saved seek timestamp is tied to the first visit
- confidence: sure

## A turning owner with no remap can date an upcoming reverse crossing in the past
- where: src/engine/time/owner.ts:86 (mixTime)
- scenario: At mix time zero cue an owner at elapsed 200 and rate 1, cue a child at owner time 150, then ramp the owner to -1 over 200 ms. The owner's controls will read 150 on the backward leg at mix time 250. Its child's start mark instead maps to -50, because the inverse extrapolates the pre-ramp rate. Adding an identity remap to the owner produces the crossing at 250.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts
- size: line
- cause: turn-aware inversion is gated on remapping
- confidence: sure

## A historical span refit can use the newest clock before the oldest retained owned clock
- where: src/engine/time/origin.ts:303 (clockAt)
- scenario: Hold a span inside an owner and alternate the span's positive rate on more than 256 frames. Keep one long child playing and a second child waiting, with different rates on the oldest retained and newest clocks, then backdate an instantaneous fade of the playing child to a time before the oldest retained rate write. The historical refit of the surviving child extrapolates the span's newest rate back to the fade because neither clock history contains that time. Running the outer owner back to the same local time instead restores and extrapolates the oldest retained span clock. The two paths disagree about the fit's remaining budget and where to place the surviving child.
- evidence: read
- severity: low
- fix: src/engine/time/origin.ts
- size: function
- cause: historical lookup falls through to the current clock
- confidence: likely

## Files read
src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts
<!-- done: 4 findings, files read: 3 -->
