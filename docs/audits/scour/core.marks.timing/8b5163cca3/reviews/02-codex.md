## Timing backdates a child clock write to an earlier crossing of the same owner time
- where: src/engine/marks/course.ts:216 (writtenAt)
- scenario: Let an owner pass local 200, run back below it, and then pass 200 again going forward. Write the child's rate on that second forward pass at local 200 and query timing after advancing another frame. The historical course installs the new rate on the first pass at 200, changing the predicted historical pass boundaries. The write should first apply on the second pass. The stint already records its actual mix time in `since`.
- evidence: read
- severity: medium
- fix: same as where
- size: function
- cause: reconstructs a recorded write time from a non-unique local reading
- confidence: sure

## Timing loses the old child clock when a write replaces a stint at the same local boundary
- where: src/engine/marks/course.ts:164 (courseOf)
- scenario: While an owner is running, set its child's rate at owner time 200, let the owner reverse and return forward, then set a different child rate at owner time 200 on the second forward pass. The two stints have the same local floor. Timing drops the first write entirely through `nextBelow`, though it was in force between the two writes whenever the owner read at or above 200.
- evidence: read
- severity: medium
- fix: same as where
- size: function
- cause: traverses current local coverage for a historical query
- confidence: sure

## Timing uses the owner's current direction to invert past flat remap segments
- where: src/engine/marks/course.ts:107 (reachChild)
- scenario: Give an owner a nondecreasing remap that reads local 200 from owner elapsed 200 through 300. Run forward through the plateau, with a child starting at local 200, and reverse the owner after it has passed the plateau. Query the child's timing. The historical forward stage now uses the reverse inverse, which places arrival at elapsed 300. The child first reached its start at elapsed 200, which is the edge that the forward stage should use.
- evidence: read
- severity: medium
- fix: same as where
- size: line
- cause: remap inverse takes direction from the live voice instead of the stage being inverted
- confidence: sure

## Timing substitutes a later owner ramp for the rate a finished child left at
- where: src/engine/marks/course.ts:402 (paceAt)
- scenario: Let a child finish under an owner running at rate 1, with a longer sibling keeping the owner alive. After the child finishes, set the owner to rate 2 and then ramp it to 3. Ask timing for the finished child while its record is available. Timing selects the correct earlier straight stage but evaluates the later ramp at the child's departure, returning the ramp's starting rate 2 instead of 1 and treating that earlier stage as bent.
- evidence: read
- severity: medium
- fix: same as where
- size: function
- cause: falls back from the historical stage to the live clock's ramp
- confidence: sure

## A loop override keeps the old starting elapsed for a pending voice turned backward
- where: src/engine/marks/timing.ts:296 (clockFor)
- scenario: On a running mix cue a 100 ms patch to start at host time 200, with no seek and the default forward rate. Before it starts, set its handle's rate to -1 and ask for timing with `{ loop: 2 }`. The pending rate flip puts its actual clock at elapsed 100. Timing keeps that anchor because the cue rate was forward and the handle was written, so the requested two-pass playback still reaches zero at host time 300. A matching cue with two passes and the same pending rate flip starts at elapsed 200 and runs to host time 400.
- evidence: read
- severity: medium
- fix: same as where
- size: function
- cause: treats a pending rate flip's implicit end anchor as an explicit clock placement
- confidence: sure

## Files read

src/engine/marks/course.ts
src/engine/marks/timing.ts

<!-- done: 5 findings, files read: 2 -->
