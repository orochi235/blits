## An owned frozen record can miss the last backward crossing in a sparse frame
- where: src/engine/time/origin.ts:277 (ownedRunBack)
- scenario: Give a child with a stateful patch and freeze before its start a stagger of 100 ms. Probe while the child reads 50 ms, then let its owner advance it past 100 ms, reverse the owner, and probe only after the child is back below 100 ms. The step interval contains the backward crossing, but the initial reading of 50 ms fails the endpoint check. The frozen record misses its final step to the crossing.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: endpoint test assumes a single monotone interval
- confidence: sure

## The backward edge of an owner's remap plateau is ignored when freezing a child at its end
- where: src/engine/time/origin.ts:228 (crossing)
- scenario: Give an owner a monotone remap that holds its children's clock at 50 ms over a range of its own time. Give a child a 100 ms stateful patch, initial seek 150, rate -1, and freeze after its end. Probe once while the owner reads above 50 ms and the child is within its pass. Reverse the owner and next probe once it reads below 50 ms. The child's end was reached at the high edge of the plateau, but the search returns the low edge and steps the frozen state through the duration of the plateau.
- evidence: read
- severity: low
- fix: src/engine/time/origin.ts
- size: function
- cause: remap inversion always uses the forward edge
- confidence: sure

## An anchor to a past mix mark shifts when its owner changes rate
- where: src/engine/time/origin.ts:237 (ownerReading)
- scenario: Start an owner at mix time 0 at rate 1 and give a separate voice a named start at mix time 80. At mix time 100 set the owner's rate to 2, then cue a child anchored with that named start plus 100 owner ms. The owner actually read 80 at the mark, so the child should start at owner time 180. The anchor extrapolates the current clock back to the mark, reads 60, and places the child at 160.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts
- size: function
- cause: current clock used for a historical mark
- confidence: sure

## A nested owner's fade origin depends on whether it was probed before clock compaction
- where: src/engine/time/origin.ts:314 (startedAt)
- scenario: Start an inner owner at outer time 100 with a 1000 ms fade and an ongoing child patch. From mix time 201 through 480 alternate the outer owner's rate between 2 and 3 on each sync. The first probe at 480 can extrapolate the inner owner's start from a surviving clock after compaction discarded the clock that reached 100. A probe at 200 would have cached the actual start at 100 and produced a different weight at 480.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: start time cached lazily after history can be truncated
- confidence: likely

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 4 findings, files read: 3 -->
