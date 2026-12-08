## A voice misses the backward crossing after a forward-to-reverse ramp
- where: src/engine/time/origin.ts:74 (ranBackOn)
- scenario: A staggered voice ramps from +1 to -1 over 400 ms while its clock reads 100 ms. It turns at 200 ms of elapsed voice time and crosses a subject's 150 ms start on the way back. The anchor bound and canRunBack reject the ramp, so ranBackTo cannot recover that crossing, even from the past clock after the next rate write. A backward search should include the leg after the turn.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: backward detection only considers the starting leg
- confidence: sure

## Owned end detection misses the forward recrossing of a reversing ramp
- where: src/engine/time/origin.ts:218 (crossing)
- scenario: A frozen-after child previously stepped past its 100 ms end. At elapsed 150 ms it ramps from -1 to +1 over 400 ms while its owner advances steadily. It passes 100 ms running backward, bottoms out at 50 ms, then reaches 100 ms running forward. If it steps inside the pass before leaving again, endOrigin searches for the new forward crossing. timeWith returns the earlier backward crossing and the direction filter rejects it, leaving the original end time for the freeze step.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: direction is checked after choosing a single inverse
- confidence: sure

## Owned backward crossing reads the restored child clock for frames before the restore
- where: src/engine/time/origin.ts:247 (clockAt)
- scenario: An owned child runs at rate 1 until owner time 100, then its handle sets rate 2. Its elapsed is 140 at owner time 120. Reverse the owner and sync from 120 to 80 in one frame. unfit restores the earlier child clock before the subject steps. For a subject staggered by 130 ms, the backward crossing is at owner time 115, but clockAt reads the restored rate-1 clock at the previous frame, gets 120 instead of 140, and ownedRunBack rejects the interval. The subject should step to the actual crossing.
- evidence: read
- severity: medium
- fix: src/engine/time/span-clock.ts
- size: function
- cause: historical reads ignore the child clocks moved to later
- confidence: sure

## An owner ramp can map a child mark to a time when the owner never read it
- where: src/engine/time/owner.ts:74 (mixTime)
- scenario: An owner starts a ramp from +1 to -1 over 400 ms at elapsed 200. A child's local mark at owner time 150 is reached on the returning leg at 450 ms after the ramp starts. mixTime takes timeWith because backs is false for a sign-changing ramp and returns 50 ms before the ramp starts. Reading the owner at the returned time extrapolates its starting leg instead of locating the upcoming mark.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: inverse selection uses the direction of the whole ramp
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 4 findings, files read: 3 -->
