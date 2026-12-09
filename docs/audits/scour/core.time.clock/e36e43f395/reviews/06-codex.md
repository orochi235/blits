## Backward playback through a flat owner remap predicts a child's boundary too late
- where: src/engine/time/owner.ts:74 (mixTime)
- scenario: Give an owner a 1000 ms remap over [0, 1000] whose curve stays at 0.5 from phase 0.25 to 0.75. Run it backward from elapsed 1000 with a child whose start is 500. The child clock first reaches 500 after 250 ms of backward playback. The inverse always selects the forward edge of the plateau (owner elapsed 250), so the predicted boundary is 750 ms into playback. This feeds child end and coast predictions through Voice.reaches.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/remap.ts
- size: function
- cause: direction-independent plateau inverse
- confidence: sure

## An owned frozen stateful voice loses the crossing time of a keep-state seek
- where: src/engine/time/origin.ts:156 (origin)
- scenario: Put a 100 ms stateful child with freeze after in a rate-1 owner. Advance to child time 40, then seek the child to 120 with state keep. The previous clock predicts the end after it was left, so origin falls back to the current clock and extrapolates the end back to mix time 20. The child crossed its end at mix time 40 in the seek. The frozen-state step target in endFor can therefore discard the interval before the actual crossing.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: owned freeze uses a start-origin lookup that extrapolates over seeks
- confidence: sure

## Stopping an owner can hide a backward crossing from a frozen child
- where: src/engine/time/origin.ts:208 (ownedRunBack)
- scenario: Start a frozen-before, looping stateful child at owner time 100. Probe at mix time 200, reverse the owner at rate -1, then sync to 325 without probing. Set the owner rate to 0 before probing. The child crossed its start at mix time 300, but ownedRunBack evaluates both ends of the interval with the new parked owner clock, which reads 75 at both ends. The child misses its final step from 200 to 300. The same pause on an unowned voice can recover the crossing from its past clocks.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: retrospective crossing search reads only current clock segments
- confidence: sure

## Clock history trimming changes the stagger origin of a subject first probed late
- where: src/engine/time/origin.ts:47 (leave)
- scenario: Start a long-running stateful voice at rate 1 with a subject stagger of 100 ms. Starting at mix time 1000, alternate its rate between 2 and 1 every 10 ms with a slider for 257 changes. First probe that subject after the last change. Trimming drops the segment that reached its delay at 100. The oldest retained segment starts at 2270 at elapsed 2910 with rate 1, so origin extrapolates a start of -540 and the subject's first step counts 640 ms too much.
- evidence: read
- severity: low
- fix:
- size: design
- cause: evicted origin replaced by extrapolation from an unrelated segment
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/origin.ts
src/engine/time/owner.ts

<!-- done: 4 findings, files read: 3 -->
