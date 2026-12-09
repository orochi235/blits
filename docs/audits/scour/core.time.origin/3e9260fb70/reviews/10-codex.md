## Replaying an owned keep-state seek freezes state at the original visit
- where: src/engine/time/origin.ts:93 (keptEnd)
- scenario: Cue a 100 ms stateful child with freeze after on a rate-1 owner. At mix time 80 seek the child to 120 with state keep. At 90 reverse its owner, run back to local 70 at mix time 110 and probe so the child steps inside its pass. Run the owner forward again and next probe at 130. The child jumps past its end when the restored seek is replayed at mix time 120. keptEnd returns the original seek timestamp 80. endFor rejects that stale timestamp, and endOrigin cannot find a continuous crossing over the jump, so the record stays stepped only to 110 instead of 120.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: owned seeks retain one absolute timestamp across repeat visits
- confidence: sure

## A nested remap dates reverse crossings at the forward edge of a plateau
- where: src/engine/time/owner.ts:84 (mixTime)
- scenario: Give an inner owner a positive rate and a remap that reads 100 from its local elapsed 100 through 300. Cue a child at 100 under it. Sync the outer owner through 400 and set its rate to -1. The inner owner's remapped clock reaches 100 again at mix time 500. A child's start mark queried over 400–800 is dated at 700 because mixTime selects the forward edge of the plateau from the inner owner's own positive rate even though its parent is running it backwards.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: remap inverse uses local direction instead of composed direction
- confidence: sure

## A projection loses an established nested fade start after clock compaction
- where: src/engine/time/origin.ts:364 (startedAt)
- scenario: Cue a fading inner owner at outer local time 100 with a 1000 ms fade, and give it a constant child. The outer runs at rate 1 through mix time 200, then alternates rates 2 and 3 each millisecond through 480. The live fade still starts at 100, as in the existing nested fade compaction test. Project the next frame and probe the same child. The copied inner owner has no entry in the start cache, and the remaining outer clocks extrapolate from a later rate segment. The projected child's weight differs from the next live frame even though the controls are unchanged.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: design
- cause: confirmed start is cached by object identity and lost on copy
- confidence: sure

## A frozen stateful patch loses the time its clock paused at the end
- where: src/engine/time/origin.ts:113 (keptLocalEnd)
- scenario: Use a 100 ms patch with freeze after and a step that accumulates dt. Probe at 50, pause the handle at elapsed 100, resume rate 1 at mix time 150, and next probe at 175. At exactly elapsed 100 the patch still steps, so the state at 175 should match playback that also probed just before resuming at 150. keptLocalEnd walks past the clock that held elapsed 100 and returns the original arrival at mix time 100. The sparse probe omits the 50 ms held at the end.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: end lookup skips a hold at the freeze boundary
- confidence: likely

## Restoring an owner's rate leaves descendant fades on the displaced clock
- where: src/engine/time/span-clock.ts:16 (unfit)
- scenario: Use nested rate-1 owners and probe a leaf with stagger 300 and a 100 ms fade in before its subject starts. At mix time 100 set the inner owner's rate to 2. At 120 reverse the outer owner, then at 150 turn it forward from local 90. Recomputing the waiting leaf's origin during that last rate write gives mix time 360 on the inner owner's restored rate-1 clock. At 160 the inner owner's rate-2 segment returns, which puts the leaf's actual origin at 260. unfit reorigins only the inner owner. The already-probed leaf still has fade origin 360 and shows zero weight at 270, while a subject first probed then fades from 260.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: automatic clock restoration omits descendants from origin invalidation
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts
<!-- done: 5 findings, files read: 3 -->
