## Clock compaction forgets intermediate owner seeks made in one frame
- where: src/engine/time/trim.ts:186 (legsOf)
- scenario: Give a playing parent two handle seeks at the same sampled mix time. The first takes a child's stateful record below its delay, and the second takes it back past the delay, above its previous reading. Leave the child on the same stint throughout the two seeks, then make enough ordinary rate writes that its stint covering that frame is compacted. The compactor groups both owner seeks into a single break and reads only the times before and after it. The intermediate landing that should restart the record never reaches dating, so compaction can discard the clock that dates that restarted record. The untrimmed reader counts the two seeks individually by write order.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: design
- cause: owner breaks carry mix time without write order
- confidence: likely

## Compaction treats a child's extrapolated clock below its start as play
- where: src/engine/time/trim.ts:238 (across)
- scenario: Cue a child under a reversible owner, seek the child forward so its clock still reads past a subject's delay at its start, then run the owner back past that start. The backward lookup in map.ts can date the return to the first pose at the child's closing edge even though the clock has not read the delay there. Compaction splits legs at ancestors' starts and at stint boundaries, but never at the child's own start. It can credit a later extrapolated crossing below that start instead of protecting the stint that dates the closing edge when old clocks are compacted.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: backward crossing retention omits the child's closing edge
- confidence: likely

## Files read

src/engine/time/origin.ts
src/engine/time/span-clock.ts
src/engine/time/trim.ts

<!-- done: 2 findings, files read: 3 -->
