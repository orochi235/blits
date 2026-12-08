## An owned subject freezes at the wrong time after its owner's reverse speed changes
- where: src/engine/time/origin.ts:208 (ownedRunBack)
- scenario: A child with a stateful patch, freeze before, and stagger 60 follows an owner that runs forward from 0 to 100, then backward at -1. Probe at mix time 110, sync to 160 without probing, and change the owner's rate to -2. The next probe below the child's stagger uses the new owner clock extrapolated backward and stops stepping at mix time 150. The owner actually crossed 60 at mix time 140.
- evidence: read
- severity: medium
- size: design
- cause: crossing search reads current clocks across historical rate changes
- confidence: sure

## A scheduled child exit is dated at the wrong edge of a remap plateau on reversal
- where: src/engine/time/owner.ts:74 (mixTime)
- scenario: An owner remaps 0–400 ms so its children read 100 ms throughout owner time 100–300, then turns back from 400 at rate -1. A child that exits backward at child time 100 reaches that boundary at owner time 300. The inversion instead dates its exit at owner time 100, delaying its fade; the live move notices the exit when it reaches the plateau and clamps the erroneous future timestamp to the observing frame.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/remap.ts
- size: function
- cause: inversion always chooses the forward edge of a plateau
- confidence: sure

## Heading reports motion while an owner remap holds the child clock still
- where: src/engine/time/owner.ts:231 (heading)
- scenario: Run an owner backward through a remap that holds child time 100 between owner times 100 and 300. Cue a new child at 100 in the middle of that plateau. The start predicate sees negative heading and keeps the child pending even though the owner's child clock is standing still at its exact start, where the predicate permits a start.
- evidence: read
- severity: medium
- size: function
- cause: heading multiplies rates without checking remap plateaus
- confidence: sure

## Rewinding an owned child past a ramp's turn also undoes the earlier ramp command
- where: src/engine/time/span-clock.ts:19 (unfit)
- scenario: At owner time 100, ramp a playing child from +1 to -1 over 100 ms. Advance past owner time 150 so the child clock is reanchored at the turn, then run the owner back to 125. The child restores the clock from before the rate command and reads 125 ms (assuming it began at owner time 0), although the ramp should still be active there and read 118.75 ms. On moving forward again, the stored post-turn clock comes back at 150 and skips the first half of the ramp again.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: the turn replaces the anchor used as the undo boundary without storing the pre-turn ramp
- confidence: sure

## A new rate written at a restored anchor leaves a superseded later rate queued
- where: src/engine/time/span-clock.ts:25 (unfit)
- scenario: Set a playing owned child's rate to 2 at owner time 100 and to 3 at 200. Run the owner back to exactly 100, where the child has restored its rate-2 clock. Write rate 4 there and run the owner forward again. Because the write occurs at the restored anchor, the handle skips replacing and leaves the old rate-3 clock in later. At 200 the child jumps back to the old elapsed and rate instead of continuing on the new rate-4 branch.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts
- size: line
- cause: same-anchor rate replacement does not discard later clocks
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 5 findings, files read: 3 -->
