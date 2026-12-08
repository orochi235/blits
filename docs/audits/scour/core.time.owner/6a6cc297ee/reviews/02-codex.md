## A child cued after an owner rewind can spend its fade-in before it exists
- where: src/engine/time/origin.ts:227 (startedAt)
- scenario: Let an owner run to 300 ms, seek it to 100 ms, then cue a new child with owner-local start 150 ms and a 100 ms fade-in. When the owner reaches 150 ms again, the child starts with a completed fade. The origin search finds the owner's original crossing at mix time 150 ms, and the cue-time correction is skipped because the owner read 100 ms at cue. The fade should begin at the crossing after the cue.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: origin search includes crossings before the child was cued
- confidence: sure

## Rewinding across a child seek also undoes a rate write that preceded it
- where: src/engine/time/span-clock.ts:16 (unfit)
- scenario: Under an owner, change a live child's rate from 1 to 2 at owner time 100, then seek that child at owner time 150. Set the owner's rate to -1 and sync 25 ms later, when it reads 125. The child runs on its original rate-1 clock, even though at 125 on the forward pass it ran on the rate-2 clock. The seek reanchors the current clock at 150 without preserving the displaced rate-2 segment in the stack that unfit uses, so undoing that anchor jumps straight to the pre-write clock. Forward playback over the same interval also misses rate 2.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts
- size: function
- cause: a seek moves the anchor without saving the clock needed for owner rewind
- confidence: sure

## A child freezing after its second pass through the end misses its final state step
- where: src/engine/time/origin.ts:156 (origin)
- scenario: Cue an owned 100 ms stateful child with freeze-after, and probe it at its end. Reverse its owner until the child is back inside the pass and probe it there. Turn the owner forward and probe after the child reaches the end again. The owned freeze-after path asks originOf for the end and gets the first crossing, which is earlier than the probe inside the pass. The step is skipped, leaving the frozen state at the last interior probe instead of stepping to the second end crossing.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: first-crossing lookup is reused for a recurring end crossing
- confidence: sure

## A reversing owner starts a child's exit fade at the wrong end of a remap plateau
- where: src/engine/time/owner.ts:74 (mixTime)
- scenario: Use an owner remap that reads child time 100 throughout owner times 100–200. Let a child starting at child time 100 play beyond that plateau, then reverse the owner. The child's backward exit is detected when the owner first reaches the plateau at owner time 200, but mixTime maps the exit to owner time 100 because ownTimeFor chooses the first crossing in the forward direction. The fade is dated later than the detected exit and stays at full weight until that later date.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/remap.ts
- size: function
- cause: remap inversion uses the forward edge for both directions
- confidence: sure

## Keeping state on an owner seek past a child's end drops the unprobed time before the seek
- where: src/engine/time/origin.ts:85 (keptEnd)
- scenario: Cue a stateful 200 ms child with freeze-after under an owner. Last probe at mix time 50, sync to 100 without probing, then seek the owner from 100 to 1000 with state: 'keep' and probe. The frozen child is left at its 50 ms state. The owned end lookup extrapolates the post-seek clock to place the end at mix time -700, so it never steps the real interval from 50 to the seek at 100. The equivalent unowned seek uses keptEnd and steps up to the seek.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: seek-edge detection excludes owned clocks
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts
<!-- done: 5 findings, files read: 3 -->
