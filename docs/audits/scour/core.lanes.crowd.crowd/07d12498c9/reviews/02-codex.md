## Retargeting a lodged tween overwrites the data needed to recover its previous sample
- where: src/engine/lanes/crowd/crowd.ts:171 (Crowd.restale)
- scenario: Probe a busy crowd's single-subject tween halfway through its run, queue a set at that voice time, then evaluate the patch directly via its public at method at that time before the mix refills. That commits the change without updating the mix's subject record. Motions.write notifies the watcher, but restale only clears READY. The write changes the same hot buffer unbare reads, so a repeat mix probe can settle the replacement stretch as though the first probe had read it.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanevoices.ts
- size: line
- cause: lazy sample aliases mutable lodged run
- confidence: sure

## Crowd keyframes and motions give weight signals a gap measured from an older probe
- where: src/engine/lanes/crowd/crowd.ts:364 (rows)
- scenario: Give a single-subject keys or tween voice a weight signal such as Math.min(1, setting.dt / 100) and probe that subject every 16 ms. After the initial general read, a busy crowd weighs and folds the voice without advancing its record's probed time. The following signal reads 32 ms from the old general read instead of 16 ms from the previous frame, so both the reported dt and the weight diverge from the ordinary lane and general paths.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: weight reads omit the subject record timestamp update
- confidence: sure

## A NaN signal weight poisons a crowded motion channel
- where: src/engine/lanes/crowd/crowd.ts:462 (rows)
- scenario: After a single-subject tween on a sum channel has a numbered stretch, let its weight signal return NaN for a frame, for example from dividing by a zero input range. Weighed preserves NaN and the copied-stretch path's w <= 0 check lets it through, so folding turns the subject's channel into NaN. The general path and the crowd's move path treat this weight as silent.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: nonpositive guard admits NaN
- confidence: sure

## A silent crowd probe can make a later audible probe reuse a sample the voice never gave
- where: src/engine/lanes/crowd/bare.ts:84 (bareRows)
- scenario: Warm up a single-subject tween so its stretch is numbered. Set its weight to zero, sync to a new time, and probe the subject. Queue a set at the current voice time, restore a positive weight, and probe again without syncing. The zero-weight fill marked the row sampled. On the refill, move settles the silent fill's old tween value into the record and reuses it, leaving the set unapplied to that probe. A silent general read leaves no delta to reuse, so the newly audible read applies the set.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/crowd.ts
- size: function
- cause: silent rows record reusable motion samples
- confidence: sure

## Files read
src/engine/lanes/crowd/bare.ts
src/engine/lanes/crowd/crowd.ts
src/engine/lanes/crowd/placed.ts
src/engine/lanes/crowd/seat.ts
<!-- done: 4 findings, files read: 4 -->
