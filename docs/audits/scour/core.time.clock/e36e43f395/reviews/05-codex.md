## A child running forward through two negative rates loses its freeze cutoff
- where: src/engine/time/origin.ts:176 (origin)
- scenario: Cue a stateful 100 ms child with freeze 'after' under a rate-1 owner, starting the child at owner time 150. Probe at mix time 200, when the child has played 50 ms, then set both the child's and the owner's rates to -1. The two reversals make the child advance to its end at mix time 250. Probe after 250. The prior child clock did not reach 100 before it was left, and timeWith on the current child clock returns Infinity for 100 because its local rate is negative. The frozen record receives an infinite step cutoff instead of stopping at 250.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts, src/engine/fold/contribution.ts
- size: design
- cause: forward-only origin inversion in owner coordinates
- confidence: sure

## An owner's keep-state seek across a child's end invents an earlier freeze cutoff
- where: src/engine/time/origin.ts:176 (origin)
- scenario: Probe a stateful 100 ms child with freeze 'after' at mix time 0 under a rate-1 owner. At mix time 50 seek the owner from 50 to 150 with { state: 'keep' } and probe again. The child reached its end at the seek, so its final step should cover 50 ms. The saved owner clock would reach 100 too late, so origin extrapolates the new owner clock backward to mix time 0 and the child takes no final step.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts, src/engine/fold/contribution.ts
- size: function
- cause: seek discontinuity treated as continuous clock motion
- confidence: sure

## A same-frame owner seek can make a newly cued child's fade start too early
- where: src/engine/time/origin.ts:195 (ownerReadingAt)
- scenario: Pause an owner at 100 ms. At mix time 200 cue a child at the owner's current position with a 200 ms fade-in, then seek the owner to 150 in the same frame. At mix time 210 the historical lookup for the child's cue uses the clock after the seek, since its anchor equals the cue timestamp. startedAt loses the cue clamp and uses mix time 100, so the fade is 55% in instead of 5% in.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts, src/engine/voice/cue.ts
- size: design
- cause: historical clock selection omits order within a frame
- confidence: sure

## Children wait at their start on a remapped plateau while the owner runs backward
- where: src/engine/time/owner.ts:231 (heading)
- scenario: Use an owner with rate -1, seek 200, and remap { window: [0, 200], length: 400, curve: { linear: [0, [0.5, 0.25], [0.5, 0.75], 1] } }. Cue a child at owner time 100. The remapped clock is standing at 100 for the first 100 ms, so the child is eligible to start at once. heading reads the raw rate -1 throughout the plateau. startsOn keeps the child pending until the owner's reading falls below 100, where it remains pending.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts, src/values/motion/easing/remap.ts
- size: function
- cause: direction calculation ignores stationary remap segments
- confidence: sure

## A backward remapped owner reports a child's mark at the far edge of a plateau
- where: src/engine/time/owner.ts:77 (mixTime)
- scenario: Give an owner rate -1, seek 400, and remap { window: [0, 200], length: 400, curve: { linear: [0, [0.5, 0.25], [0.5, 0.75], 1] } }. A child's mark at owner time 100 is first reached at mix time 100, when the owner's own clock reaches 300. mixTime inverts the remap to own time 100, the first crossing in the forward direction, and reports mix time 300 instead.
- evidence: read
- severity: medium
- fix: src/engine/time/owner.ts, src/values/motion/easing/remap.ts
- size: design
- cause: the remap inverse selects the forward edge in both directions
- confidence: sure

## A keep-state seek exactly to the freeze edge loses the earlier crossing
- where: src/engine/time/origin.ts:87 (keptEnd)
- scenario: Probe a rate-1 stateful 100 ms voice with freeze 'after' at mix time 0, sync to 150 without probing, and seek the voice to exactly 100 with { state: 'keep' }. Sync to 160 and probe. keptEnd skips the saved clock because the current anchor equals the end, so the final step runs to mix time 150, the seek, instead of the original crossing at 100.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: freeze lookup excludes a clock anchored exactly at the end
- confidence: sure

## A second owner rate change can erase the child's last backward crossing
- where: src/engine/time/origin.ts:214 (ownedRunBack)
- scenario: Cue a looping stateful child at owner time 100 with freeze 'before'. Probe at mix time 200, then turn the rate-1 owner back at rate -1. Sync to 325 without probing, set the owner back to rate 1, then probe at 335. The child is before its start again and should step through mix time 300, when it crossed backward. ownedRunBack extrapolates the owner's newest forward clock back to the previous probe, reads below the child's start there, and returns NaN without considering the saved backward clock.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: design
- cause: historical crossing search reads current owner controls
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/origin.ts
src/engine/time/owner.ts
<!-- done: 7 findings, files read: 3 -->
